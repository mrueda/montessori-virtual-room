import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { Support, Wrist } from "../grip";
import { seatedGuide } from "../seatedGuide";
import { contacts, v } from "./objects";

const { clamp, lerp } = T.MathUtils;
// A minimum-jerk reach starts and ends with zero velocity and acceleration.
export function ease(t: number, start: number, end: number) {
  const x = clamp((t - start) / (end - start), 0, 1);
  return x * x * x * (10 + x * (6 * x - 15));
}
export function hold(t: number, a: number, b: number, c: number, d: number) {
  return ease(t, a, b) - ease(t, c, d);
}
export type Direction = {
  at: T.Vector3;
  focus?: T.Vector3;
  grip?: number;
  span?: number;
  yaw?: number;
  right?: Wrist;
  left?: Support;
  lean?: number;
  sway?: number;
};

export function stage(gltf: GLTF, origin: T.Vector3, floor = false) {
  const root = new T.Group();
  root.position.copy(origin);
  const reach = seatedGuide(gltf, origin, floor ? "cube" : "tablet");
  const home = floor ? v(-0.229, 0.151, 0.014) : v(-0.23, 0.096, -0.202);
  function animate(
    split: number,
    duration: number,
    sample: (time: number) => Direction,
  ) {
    function pose(seconds: number) {
      const t = clamp(seconds, 0, duration);
      const hand = sample(t);
      reach(
        t,
        hand.at,
        hand.grip ?? 0,
        hand.yaw ?? 0,
        hand.focus ?? hand.at,
        hand.span ?? 0,
        hand,
      );
    }
    pose(0);
    return { root, pose, split, duration };
  }
  return { root, animate, home, shadow: contacts(root) };
}

// A part can have its own geometry and movement, including two-handed
// work. Evaluate every position from lesson time so a seek is reversible.
type Carry = {
  object: T.Object3D;
  to: T.Vector3;
  start: number;
  seconds: number;
  offset?: T.Vector3;
  support?: T.Vector3;
  turn?: number;
  yaw?: number;
  span?: number;
  lift?: number;
  side?: number;
  lean?: number;
  sway?: number;
  shadow?: (at: T.Vector3, height: number, yaw: number) => void;
  move?: (s: number, hand: Direction) => void;
};
export function carries(home: T.Vector3) {
  const parts: (Carry & {
    from: T.Vector3;
    angle: number;
    contact: T.Vector3;
    end: number;
    repeat: boolean;
  })[] = [];
  const last = new Map<T.Object3D, (typeof parts)[number]>();
  const point = v(),
    projection = v(),
    up = v(0, 1, 0),
    look = v();
  function add(action: Carry) {
    const { object, offset, seconds, start } = action;
    const prev = last.get(object);
    const part = {
      ...action,
      from: prev?.to ?? object.position.clone(),
      angle: prev?.turn ?? prev?.angle ?? object.rotation.y,
      contact: offset ?? v(),
      end: start + seconds,
      repeat: !!prev,
    };
    parts.push(part);
    last.set(object, part);
  }
  function sample(t: number): Direction {
    let current = 0;
    for (let i = 0; i < parts.length; i++) {
      const m = parts[i];
      if (t >= m.start) current = i;
      if (t < m.start && m.repeat) continue;
      const s = (t - m.start) / m.seconds;
      const lift = hold(s, 0.245, 0.457, 0.578, 0.782);
      const travel = ease(s, 0.335, 0.697);
      const p = m.object.position.lerpVectors(m.from, m.to, travel);
      p.y += (m.lift ?? 0.078) * lift;
      // Small arcs, with the piece level before it touches the surface.
      p.z += (m.side ?? -0.009) * Math.sin(Math.PI * travel);
      const yaw = lerp(m.angle, m.turn ?? m.angle, ease(s, 0.34, 0.662));
      m.object.rotation.y = yaw;
      m.shadow?.(p, p.y - lerp(m.from.y, m.to.y, travel), yaw);
    }
    const m = parts[current];
    const prev = parts[current - 1],
      next = parts[current + 1];
    const s = (t - m.start) / m.seconds;
    const closing = hold(s, 0.178, 0.242, 0.783, 0.846);
    const reach = ease(s, 0, 0.185);
    const lift = ease(s, 0.84, 0.997);
    const consecutive = prev && m.start - prev.end < 0.7;
    const yaw = m.object.rotation.y;
    const obj = m.object.position;
    point.copy(m.contact).applyAxisAngle(up, yaw).add(obj);
    if (consecutive) {
      projection
        .copy(prev.contact)
        .applyAxisAngle(up, prev.turn ?? prev.angle)
        .add(prev.to);
      projection.y += 0.073;
    } else projection.copy(home);
    const rest = !next || next.start - m.end >= 0.7;
    const withdraw = rest ? ease(s, 0.85, 1.128) : 0;
    const continuing = consecutive && !!prev.support && !!m.support;
    const keepSupport = !rest && !!next.support && !!m.support;
    const at = v().lerpVectors(projection, point, reach);
    at.y += 0.027 * Math.sin(reach * Math.PI) + 0.073 * lift;
    at.lerp(home, withdraw);
    // Look ahead before the hand travels. Anchor the change of gaze to
    // the same pair of pieces on either side of the timing boundary.
    look.copy(obj);
    if (prev && t < m.start + 0.12)
      look.lerpVectors(prev.to, obj, ease(t, m.start - 0.29, m.start + 0.12));
    else if (next)
      look.lerp(next.from, ease(t, next.start - 0.29, next.start + 0.12));
    const gripYaw = m.yaw ?? 0;
    const hand: Direction = {
      at,
      grip: closing,
      focus: look,
      yaw:
        lerp(
          consecutive ? (prev.turn ?? prev.angle) + (prev.yaw ?? 0) : 0,
          yaw + gripYaw,
          reach,
        ) *
        (1 - withdraw),
      span:
        lerp(consecutive ? (prev.span ?? 0) : 0, m.span ?? 0, reach) *
        (1 - withdraw),
      lean: (m.lean ?? 0) * hold(s, 0, 0.21, 0.83, 1.09),
      sway: (m.sway ?? 0) * hold(s, 0, 0.21, 0.83, 1.09),
    };
    if (m.support) {
      const target = m.support.clone().applyAxisAngle(up, yaw).add(obj);
      if (continuing) {
        projection
          .copy(prev.support!)
          .applyAxisAngle(up, prev.turn ?? prev.angle)
          .add(prev.to);
        projection.y += 0.073;
        target.lerp(projection, 1 - reach);
        target.y += 0.027 * Math.sin(reach * Math.PI);
      }
      if (keepSupport) target.y += 0.073 * lift;
      const use =
        (continuing ? 1 : ease(s, 0.007, 0.178)) *
        (keepSupport ? 1 : 1 - ease(s, 0.847, 1));
      const angle = continuing
        ? lerp(
            (prev.turn ?? prev.angle) - (prev.yaw ?? 0),
            yaw - gripYaw,
            reach,
          )
        : yaw - gripYaw;
      hand.left = {
        at: target,
        use,
        grip: closing,
        span: hand.span ?? 0,
        yaw: angle,
      };
    }
    m.move?.(s, hand);
    return hand;
  }
  return { add, sample };
}
