import * as T from "three";
import type { StopId } from "../../src/content/en/tours";
import { doorMotionSound, type PlayDoor } from "../school/doorSound";
import { guideSpot, type mountGuide } from "../school/guide";
import { speechCues } from "../people/speech";
import type { PresentationScene } from "../people/presentationScene";
import type { Portal } from "../school/layout";
import stride from "../school/walk.json";
import { routeMotion, strideAt, turn, type Leg } from "./route";

type Host = ReturnType<typeof mountGuide>;
export type Visit = {
  stop: StopId;
  previous?: StopId;
  audio: HTMLAudioElement;
  walk: boolean;
  arrive: () => void;
};

const { smoothstep, lerp } = T.MathUtils;

// On a slow device, preserve the individual steps. A hidden tab or a
// shader compilation must never consume the entire walk between two frames.
export function walkClock() {
  let last: number | undefined;
  let elapsed = 0;
  return (time: number, active: boolean) => {
    if (active && last !== undefined)
      elapsed += T.MathUtils.clamp((time - last) / 1000, 0, 0.16);
    last = active ? time : undefined;
    return elapsed;
  };
}

function hinge(hits: T.Mesh[], id?: Portal) {
  const door = id && hits.find((item) => item.userData.id === id)?.userData;
  const target = new T.Vector3();
  return (radians: number, press = 0): T.Vector3 | undefined => {
    if (!door?.hinge) return;
    door.hinge.rotation.y = radians * door.swing;
    // Only the leaf she's holding moves. Sample the grip in world space
    // after moving both the hinge and the handle.
    return door.hinge.userData.grip?.(target, press);
  };
}

// The first heel lands a quarter cycle after the feet pass each other.
// Distance drives both the ankle pose and the sound, even on slow devices.
function footsteps(footfall: () => void, offset = 0) {
  let step = Math.floor((offset * 2) / stride.distance + 0.5);
  return (metres: number, speed: number) => {
    const next = Math.floor((metres * 2) / stride.distance + 0.5);
    if (speed > 0.4 && next > step) footfall();
    step = next;
  };
}

export function escort(
  guide: Host,
  hits: T.Mesh[],
  redraw: () => void,
  leg: Leg,
  audio: HTMLAudioElement,
  arrive: (metres: number) => void,
  optedIn: boolean,
  footfall: () => void,
  playDoor?: PlayDoor,
) {
  const enter = hinge(hits, leg.door),
    leave = hinge(hits, leg.leaving);
  // The hall and classroom are separate scenes. Leave the same door pushed
  // into the room throughout the visit, until Clara is back in the hall.
  const inside = hinge(hits, leg.entry);
  inside(-1.48);
  const opening =
    leg.door && doorMotionSound(leg.door, leg.to[0], false, playDoor);
  const closing =
    leg.leaving && doorMotionSound(leg.leaving, leg.from[0], true, playDoor);
  const route = routeMotion(leg);
  const elapsed = walkClock();
  const began = performance.now();
  const eye = new T.Vector3();
  const visitor = new T.Vector3();
  const host = new T.Vector3();
  const subject = leg.subject && new T.Vector3(...leg.subject);
  let together = 0;
  const step = footsteps(footfall, leg.strideOffset);
  audio.addEventListener("play", redraw);
  let ended = false,
    skip = false,
    timer = 0,
    disposed = false;
  return {
    skip() {
      skip = true;
      redraw();
    },
    get moving() {
      return !ended;
    },
    get together() {
      return together;
    },
    draw(t: number, reduced: boolean, presenter?: PresentationScene) {
      clearTimeout(timer);
      if (skip || (reduced && !optedIn) || (!guide.ready && t - began > 6000))
        skip = true;
      const active = !document.hidden && guide.ready;
      const time = skip ? route.duration : elapsed(t, active);
      const sample = route.sample(time);
      together = sample.together;
      const { x, z, yaw, metres, strideMetres, speed, door, pose } = sample;
      const floor = sample.y ?? groundLevel(leg.destination.place, x, z);
      const audible = active && !skip && !ended;
      if (audible) step(strideMetres, speed);
      // The entrance and hall share a scene. The front door can ease shut
      // once both Clara and the following visitor are over the threshold.
      const sweep =
        leg.door === "front-door"
          ? smoothstep(route.duration - time, 0.88, 2.12)
          : 1;
      const swing = (door?.swing ?? 0) * sweep;
      const target = enter(swing, door?.press);
      const trailing = 1.48 * (1 - smoothstep(metres, 0.66, 1.95));
      leave(trailing);
      opening?.(swing, door?.press ?? 0, audible);
      closing?.(trailing, 0, audible);
      eye.set(pose.x, pose.y, pose.z);
      visitor.copy(eye);
      let facing = yaw;
      const voice = speechCues(ended ? audio : null);
      const responseTime =
        voice.active && leg.replyAt !== undefined
          ? audio.currentTime - leg.replyAt
          : undefined;
      const replying = responseTime !== undefined && responseTime >= 0;
      presenter?.welcome(
        t,
        visitor,
        host.set(x, 1.54, z),
        responseTime,
        replying ? voice : speechCues(),
        reduced,
      );
      if (time < route.duration && !skip) {
        // Look into the next turn, then at the handle before reaching.
        const ahead = route.sample(time + 0.26);
        const attentive = Math.max(
          speed,
          Math.min(1, Math.abs(turn(yaw, ahead.yaw, 1) - yaw) * 2),
        );
        eye.x = lerp(eye.x, x + Math.sin(ahead.yaw) * 2, attentive);
        eye.z = lerp(eye.z, z + Math.cos(ahead.yaw) * 2, attentive);
        eye.y = lerp(
          eye.y,
          floor +
            1.36 -
            0.6 *
              (sample.stairs
                ? Math.abs(sample.stairs.grade) * sample.stairs.weight
                : 0),
          attentive,
        );
        if (target && door?.look) eye.lerp(target, door.look);
      }
      if (subject && ended && !reduced && !audio.paused && !audio.ended) {
        // Look over to ask the question, then let the presenter address
        // the visitor. A small pivot keeps the neck within a natural arc.
        const at = audio.currentTime;
        const glance =
          responseTime === undefined
            ? smoothstep(at, 1.12, 1.76) * (1 - smoothstep(at, 2.52, 3.32))
            : smoothstep(at, 0.05, 0.84) *
              (1 - smoothstep(responseTime, 1.44, 2.79));
        const bearing = Math.atan2(subject.x - x, subject.z - z);
        const delta = turn(yaw, bearing, 1) - yaw;
        if (leg.replyAt !== undefined)
          facing += glance * T.MathUtils.clamp(delta * 0.2, -0.28, 0.28);
        const angle = facing + glance * T.MathUtils.clamp(delta, -0.93, 0.93);
        const distance = Math.hypot(pose.x - x, pose.z - z);
        eye.set(
          x + Math.sin(angle) * distance,
          lerp(1.54, subject.y, glance),
          z + Math.cos(angle) * distance,
        );
      }
      guide.lead(x, floor, z, facing, speed, strideMetres, sample.stairs);
      guide.draw(
        t / 1000,
        eye,
        (!reduced || optedIn) && !document.hidden,
        target && door?.reach
          ? { target, hand: door.hand, reach: door.reach }
          : undefined,
      );
      guide.speak(replying ? speechCues() : voice);
      if (time >= route.duration && !ended) {
        ended = true;
        arrive(strideMetres);
      }
      if (!disposed && !document.hidden) {
        if (!ended) redraw();
        else
          timer = window.setTimeout(
            redraw,
            reduced && !optedIn && audio.paused ? 95 : 40,
          );
      }
      return pose;
    },
    dispose() {
      disposed = true;
      audio.removeEventListener("play", redraw);
      clearTimeout(timer);
      enter(0);
      leave(0);
      inside(0);
      guide.speak(speechCues());
    },
  };
}

// Walking surfaces are at different heights. The porch joins the hall at
// z=8.5, the runner is 16 mm high, and the lawn sits below the paving.
function groundLevel(place: Leg["destination"]["place"], x: number, z: number) {
  if (place === "room") return 0.006;
  if (z > 8.5) return 0.011;
  if (z < -14.43) {
    const lawn = 1 - smoothstep(x, 6.8, 7.1) + smoothstep(x, 8.9, 9.12);
    return 0.006 - 0.04 * (1 - smoothstep(z, -14.64, -14.43)) * lawn;
  }
  const runner =
    (1 - smoothstep(Math.abs(x), 0.72, 0.87)) *
    (1 - smoothstep(Math.abs(z), 7.42, 7.77));
  return 0.006 + 0.016 * runner;
}

// Meet the visitor on the paving, keeping the middle of the entrance clear.
// Starting a tour mid-greeting hands off the current position and heading.
export function welcomeWalk(footfall: () => void) {
  const step = footsteps(footfall);
  const home = guideSpot;
  const dx = 0.76,
    dz = 2.19,
    length = Math.hypot(dx, dz);
  let progress = 0,
    target = 0,
    heading: number = home.yaw;
  const out = Math.atan2(dx, dz);
  let move:
    | { elapsed: ReturnType<typeof walkClock>; start: number; yaw: number }
    | undefined;
  return {
    get moving() {
      return !!move;
    },
    get position(): [number, number] {
      return [home.x + dx * progress, home.z + dz * progress];
    },
    get yaw() {
      return heading;
    },
    invite(approach: boolean) {
      const next = approach ? 1 : 0;
      if (next === target) return;
      target = next;
      move = { elapsed: walkClock(), start: progress, yaw: heading };
    },
    draw(guide: Host, t: number, reduced: boolean) {
      if (!move) return;
      const seconds = move.elapsed(t, guide.ready && !document.hidden);
      const towards = target ? out : out - Math.PI;
      const duration = target ? 0.25 : 0.87;
      const travel = strideAt(
        length * Math.abs(target - move.start),
        seconds - duration,
      );
      const end = seconds - duration - travel.duration;
      heading = turn(move.yaw, towards, smoothstep(seconds, 0, duration));
      progress =
        move.start + (Math.sign(target - move.start) * travel.metres) / length;
      if (!target)
        heading = turn(heading, home.yaw, smoothstep(end, 0, duration));
      if (reduced || end >= (target ? 0 : duration) || target === move.start) {
        progress = target;
        heading = target ? out : home.yaw;
        move = undefined;
      }
      const [x, z] = this.position;
      if (move) step(travel.metres, travel.speed);
      guide.lead(x, home.y, z, heading, move ? travel.speed : 0, travel.metres);
    },
  };
}

export function entranceLeg(
  leg: Leg,
  host: ReturnType<typeof welcomeWalk>,
): Leg {
  const [x, z] = host.position;
  const offset = Math.min(1, (z - guideSpot.z) / 2.19);
  return {
    ...leg,
    from: [x, z],
    startYaw: host.yaw,
    camera: {
      ...leg.camera,
      z: leg.camera.z + offset * 2.35,
      yaw: lerp(leg.camera.yaw, -0.36, offset),
    },
    via: [[lerp(-0.65, -0.54, offset), lerp(10.1, 10.72, offset)]],
  };
}
