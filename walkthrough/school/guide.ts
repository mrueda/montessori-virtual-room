import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import {
  costumes,
  staffActors,
  type Actor,
  type ClassroomActor,
} from "../people/cast";
import { dress } from "../people/wardrobe";
import { createBlink } from "../people/blink";
import { restTiming, standingRest } from "../people/idle";
import { roomWalk, type Stand } from "./roomWalk";
import { createWalk, groundFeet } from "./walk";
import { stairFeet, type ShoeContact, type StairStep } from "./stairFeet";
import { createDoorReach } from "./doorReach";
import { contactShadows } from "../people/contactShadows";
import { speechCues, speechFace, type Speech } from "../people/speech";
const { smoothstep, damp, clamp } = T.MathUtils;

export const staffSpots = {
  guide: {
    place: "entrance",
    x: -1.87,
    y: 0.011,
    z: 11.6,
    yaw: 0.17,
  },
  luca: {
    place: "room",
    x: 0.78,
    y: 0.005,
    z: -0.82,
    yaw: -0.38,
  },
} as const;
export type StaffId = keyof typeof staffSpots;

export const guideSpot = staffSpots.guide;
type Grip = { target: T.Vector3; hand: "Left" | "Right"; reach: number };

// One soft body shadow plus a separate contact patch for each heel and toe.
// The school caches its shadow map. Move just these 20 vertices instead of
// invalidating the map or repainting a texture for each step.
function shoeShadows(model: T.Group) {
  const { patch, update } = contactShadows(model, "Shoe shadows", 5);
  const centre = new T.Vector3(-0.027, 0, -0.025);
  const along = new T.Vector3(0, 0, 1);
  const base = centre.clone(),
    forward = along.clone();
  return (soles?: T.Vector3[], steps?: ShoeContact[], step?: StairStep) => {
    if (!soles) return;
    const blend = step?.weight ?? 0;
    // The full shadow fits on flat landings. Fade down to individual
    // shoe contacts before its edges could spill over a riser.
    const slope = smoothstep(Math.abs(step?.grade ?? 0), 0.02, 0.29);
    patch(0, base, forward, 0.43, 0.34, 0.44 * (1 - blend * slope));
    for (let i = 0; i < soles.length; i += 2) {
      const heel = soles[i],
        toe = soles[i + 1];
      if (steps && blend === 1)
        along.subVectors(steps[i + 1].position, steps[i].position);
      else along.subVectors(toe, heel);
      along.setY(0).normalize();
      // The toe may still touch the floor as the heel rolls away.
      for (let j = 0; j < 2; j++) {
        centre.lerpVectors(heel, toe, j ? 0.82 : 0.04);
        const air = smoothstep(soles[i + j].y, 0.003, 0.097);
        const contact = steps?.[i + j];
        if (contact && blend > 0) centre.lerp(contact.position, blend);
        patch(
          i + j + 1,
          centre,
          along,
          0.095 + 0.046 * air,
          0.14 + 0.03 * air - 0.046 * blend,
          0.78 * T.MathUtils.lerp(1 - air, contact?.opacity ?? 0, blend),
          (contact?.position.y ?? 0) - 0.002,
        );
      }
    }
    update();
  };
}

// Blend a small turn towards the visitor into the recorded performance.
// The eyes find the visitor first, then relax as the head catches up.
function gaze(model: T.Group, followPassers: boolean) {
  const head = model.getObjectByName("mixamorigHead")!;
  const eyes = ["mixamorigLeftEye", "mixamorigRightEye"].map((name) => {
    const bone = model.getObjectByName(name)!;
    return { bone, rest: bone.quaternion.clone() };
  });
  const pose = head.quaternion.clone();
  // In this skeleton the straight-ahead eye axis is the eye's local X.
  const up = new T.Vector3(0, -1, 0).applyQuaternion(eyes[0].rest);
  const right = new T.Vector3(0, 0, 1);
  const forward = new T.Vector3().crossVectors(right, up);
  const centre = eyes[0].bone.position.clone().lerp(eyes[1].bone.position, 0.5);
  const target = new T.Vector3();
  const offset = new T.Quaternion();
  let turn = 0,
    tilt = 0,
    glance = 0,
    lift = 0;
  return {
    restore() {
      // Three can skip writing identical animation samples. Never feed last
      // frame's procedural adjustment back into the next sample.
      head.quaternion.copy(pose);
      for (const { bone, rest } of eyes) bone.quaternion.copy(rest);
    },
    update(
      eye: T.Vector3,
      dt: number,
      attention: number,
      nod: number,
      aside = 0,
    ) {
      pose.copy(head.quaternion);
      head.worldToLocal(target.copy(eye)).sub(centre);
      const x = target.dot(right);
      const y = target.dot(up);
      const z = Math.max(0.05, target.dot(forward));
      const contact = attention * (1 - 0.87 * Math.abs(aside));
      const yaw = Math.atan2(x, z) * contact + 0.62 * aside;
      const pitch =
        Math.atan2(y, Math.hypot(x, z)) * contact - 0.29 * Math.abs(aside);
      const maxTurn = followPassers ? 0.72 : 0.5;
      turn = damp(turn, clamp(yaw * 0.73, -maxTurn, maxTurn), 5, dt);
      tilt = damp(tilt, clamp(pitch * 0.65, -0.16, 0.15), 5, dt);
      const eyeLimit = followPassers ? 0.29 : 0.22;
      glance = damp(glance, clamp(yaw - turn, -eyeLimit, eyeLimit), 14, dt);
      lift = damp(lift, clamp(pitch - tilt + nod * 0.65, -0.12, 0.12), 14, dt);
      head.quaternion.multiply(offset.setFromAxisAngle(up, turn));
      head.quaternion.multiply(offset.setFromAxisAngle(right, nod - tilt));
      for (const { bone } of eyes) {
        bone.quaternion.premultiply(offset.setFromAxisAngle(right, -lift));
        bone.quaternion.premultiply(offset.setFromAxisAngle(up, glance));
      }
    },
  };
}

export function release(root: T.Group, keep?: T.Texture) {
  root.removeFromParent();
  const textures = new Set<T.Texture>();
  const skeletons = new Set<T.Skeleton>();
  root.traverse((node) => {
    if (node instanceof T.SkinnedMesh) skeletons.add(node.skeleton);
    if (!(node instanceof T.Mesh)) return;
    node.geometry.dispose();
    for (const mat of [node.material].flat()) {
      for (const value of Object.values(mat))
        if (value instanceof T.Texture && value !== keep) textures.add(value);
      mat.dispose();
    }
  });
  skeletons.forEach((s) => s.dispose());
  textures.forEach((t) => {
    t.dispose();
    t.image?.close?.();
  });
}

function prepare(
  { scene: model, animations }: GLTF,
  inClass: boolean,
  id: StaffId,
  stand?: Stand & { actor: ClassroomActor },
  escort = false,
) {
  const spot = staffSpots[id];
  const actor = stand?.actor ?? staffActors[id];
  const look = costumes[actor];
  const isHost = !stand && id === "guide";
  const mixer = new T.AnimationMixer(model);
  const idleClip = T.AnimationClip.findByName(animations, "Idle");
  const gestureClip = stand
    ? null
    : T.AnimationClip.findByName(animations, "Wave");
  if (!idleClip || (isHost && !gestureClip)) {
    release(model);
    return;
  }
  // The bind pose shows teeth. Hold the closed jaw from the first idle
  // frame, leaving expressions and eye motion to the controls below.
  const jaw = model.getObjectByName("Bip01_MJaw");
  const closed = idleClip.tracks.find(
    (t) => t.name === "Bip01_MJaw.quaternion",
  );
  if (closed) jaw?.quaternion.fromArray(closed.values);
  // Keep the coordinated hip, knee and ankle tracks. The captured
  // weight transfers preserve the contact of both feet with the floor.
  for (const clip of [idleClip, gestureClip]) {
    if (!clip) continue;
    clip.tracks = clip.tracks.filter(
      (track) =>
        !track.name.startsWith("Bip01_") &&
        !track.name.endsWith("Eye.quaternion"),
    );
  }
  const idle = mixer.clipAction(idleClip);
  idle.time = look.phase;
  idle.timeScale = look.rate;
  const gesture = gestureClip
    ? mixer.clipAction(gestureClip).setLoop(T.LoopOnce, 1)
    : null;
  if (inClass) {
    model.position.set(stand?.x ?? -1.85, 0.005, stand?.z ?? 0.53);
    model.rotation.y = stand?.yaw ?? -0.5;
  } else {
    model.position.set(spot.x, spot.y, spot.z);
    model.rotation.y = spot.yaw;
  }
  const face: T.SkinnedMesh[] = [];
  model.traverse((mesh) => {
    if (!(mesh instanceof T.SkinnedMesh)) return;
    mesh.receiveShadow = true;
    if (mesh.morphTargetDictionary) face.push(mesh);
    if (mesh.name === "Hair") mesh.material.alphaTest = 0.08;
  });
  function expression(blink: number, smile: number, brow = 0.09) {
    for (const mesh of face) {
      // The eyelashes live on the hair mesh and follow the eyelids.
      const weights = mesh.morphTargetInfluences!;
      const keys = mesh.morphTargetDictionary!;
      weights[keys.eyeBlinkLeft] = weights[keys.eyeBlinkRight] = blink;
      weights[keys.mouthSmileLeft] = weights[keys.mouthSmileRight] = smile;
      weights[keys.cheekSquintLeft] = weights[keys.cheekSquintRight] =
        smile * 0.26;
      weights[keys.eyeSquintLeft] = weights[keys.eyeSquintRight] =
        smile * 0.24 * (1 - blink);
      weights[keys.browInnerUp] = brow;
    }
  }
  idle.play();
  mixer.update(0);
  let smile = isHost ? 0.75 : 0.54;
  expression(0, smile);
  const focus = gaze(model, !isHost);
  const rest = standingRest(model, look.phase);
  const moveFace = speechFace(model);
  let voice = speechCues();
  let conversational = 0;
  let talk: ReturnType<typeof import("./talk").createTalk> | undefined;
  // The escort's feet must be bound before ready can start the camera.
  // Otherwise the first few metres can play with only the standing pose.
  const walk = stand || escort ? createWalk(model, mixer) : undefined;
  const climb = escort ? stairFeet(model) : undefined;
  let step: StairStep | undefined;
  const reach = escort ? createDoorReach(model) : undefined;
  const follow = stand && walk ? roomWalk(model, stand, walk.speed) : undefined;
  const shadow = shoeShadows(model);
  const align = walk ? undefined : groundFeet(model);
  const ground = () => {
    const soles = walk ? walk.ground() : align?.();
    if (!step || !climb || !walk) return shadow(soles);
    const contacts = climb.apply(step);
    if (step.weight < 1) walk.level();
    shadow(soles, contacts, step);
  };
  ground();
  let disposed = false;
  if (!stand)
    void import("./talk")
      .then(({ createTalk }) => {
        if (!disposed) talk = createTalk(model, mixer);
      })
      .catch(() => {
        /* The recording and face can still play without gestures. */
      });
  let greeted = inClass || !gesture;
  let firstLook = true;
  let arrival = 0;
  let greetingStart = -10;
  const blinkAt = createBlink(look.phase);
  let guidedStride = 0;
  let metres: number | undefined;
  let changedStride = false;
  let last: number | undefined;
  return {
    position: model.position,
    lead(
      x: number,
      y: number,
      z: number,
      yaw: number,
      blend: number,
      distance: number,
      stair?: StairStep,
    ) {
      step = stair;
      const amount = clamp(blend, 0, 1);
      changedStride ||=
        metres !== distance ||
        guidedStride !== amount ||
        model.rotation.y !== yaw;
      model.position.set(x, y, z);
      model.rotation.y = yaw;
      // The visitor may invite Clara over while she is still waving.
      // Crossfade into her first step, then retire the greeting entirely.
      greeted = true;
      if ((amount === 1 || amount < guidedStride) && gesture?.isRunning())
        gesture.stop();
      guidedStride = amount;
      metres = distance;
    },
    speak(cues: Speech) {
      voice = cues;
      moveFace(cues);
    },
    visible(show: boolean) {
      model.visible = show;
      last = undefined;
    },
    draw(time: number, eye: T.Vector3, animation: boolean, grip?: Grip) {
      // Facial expression stays alive when the body pose is held. The
      // mixer clock can be stopped by reduced motion or a paused tour.
      const blink = blinkAt(time);
      if (!animation && !firstLook && !changedStride) {
        // Looking away pauses the pose and its clock. A visitor returning
        // to the entrance should not restart the greeting or skip ahead.
        expression(blink, smile);
        last = undefined;
        return;
      }
      // When the camera moves, sample the feet on that exact frame, even
      // when skipping directly to the end or switching to reduced motion.
      if (
        !changedStride &&
        !grip &&
        last !== undefined &&
        Math.floor(time * 30) === Math.floor(last * 30)
      )
        return;
      changedStride = false;
      // A new scene may start on a different animation clock. Never
      // integrate the gaze, idle mixer or gait backwards across a handoff.
      const elapsed = last === undefined ? 0 : clamp(time - last, 0, 0.5);
      last = time;
      // Use short integration steps even when software rendering has to
      // skip frames. The aisle and the stride advance on the same clock.
      const steps = Math.max(1, Math.ceil(elapsed / 0.04));
      let walking = guidedStride;
      if (follow) {
        const { x, z } = model.position;
        for (let i = 0; i < steps; i++) walking = follow(elapsed / steps, eye);
        // The classroom host can brake for a visitor, then start again.
        // Advance the feet only as far as the body moved down the aisle.
        metres = walking
          ? (metres ?? 0) +
            Math.hypot(model.position.x - x, model.position.z - z)
          : 0;
      }
      const dt = elapsed;
      conversational = damp(conversational, voice.active ? 1 : 0, 6, dt);
      climb?.restore();
      walk?.blend(walking, metres ?? 0, animation ? dt : 0);
      const sin = Math.sin(model.rotation.y),
        cos = Math.cos(model.rotation.y);
      const dx = eye.x - model.position.x;
      const dz = eye.z - model.position.z;
      const distance = Math.max(0.1, Math.hypot(dx, dz));
      const front =
        isHost && !inClass && metres === undefined ? dz : dx * sin + dz * cos;
      const attention =
        smoothstep(front / distance, 0, 0.4) *
        (1 - smoothstep(distance, 8, 13));
      if (firstLook && !walking) {
        // Establish a settled pose even when reduced motion disables ticks.
        firstLook = false;
        focus.update(eye, 1, attention, 0);
        return;
      }
      firstLook = false;
      if (!greeted) {
        const near = isHost
          ? dz > 0 && distance <= 10
          : attention > 0.7 && distance < 4.75;
        arrival = near ? arrival + dt : 0;
        if (arrival >= 0.45) {
          greeted = true;
          greetingStart = mixer.time;
          gesture?.reset().play();
        }
      } else if (
        !inClass &&
        !isHost &&
        distance > 7 &&
        mixer.time > greetingStart + 13
      ) {
        // Only greet again after a visitor leaves and comes back.
        greeted = false;
        arrival = 0;
      }
      // Ease into the wave while the arms are down and back to idle after release.
      const phase = gesture?.time ?? 0;
      const weight = gesture?.isRunning()
        ? smoothstep(phase, 0, 0.65) * (1 - smoothstep(phase, 3.25, 4.2))
        : 0;
      const atRest = (1 - weight) * (1 - walking);
      idle.setEffectiveWeight(atRest);
      gesture?.setEffectiveWeight(weight * (1 - walking));
      talk?.blend(conversational < 0.005 ? 0 : conversational * atRest);
      focus.restore();
      reach?.restore();
      rest.restore();
      mixer.update(dt);
      const relaxed = animation
        ? atRest *
          (1 - conversational) *
          (1 - (grip?.reach ?? 0)) *
          smoothstep(mixer.time, 0, 1.3)
        : 0;
      const clock = mixer.time * look.rate;
      const { glance, inhale } = restTiming(clock + look.phase);
      // When a visitor approaches, give them more sustained attention.
      const aside =
        glance * relaxed * (0.32 + 0.68 * smoothstep(distance, 1, 2.85));
      rest.apply(clock, relaxed, !inClass || !!stand);
      ground();
      if (grip) reach?.apply(grip.target, grip.hand, grip.reach);
      const accent =
        conversational *
        (0.048 * Math.sin(mixer.time * 2.52) + voice.emphasis * 0.043);
      focus.update(eye, dt, attention, accent, aside);
      const ease = 0.054 * inhale * relaxed - 0.14 * Math.abs(aside);
      if (isHost) {
        smile = 0.65 + weight * 0.21 + ease;
        expression(blink, smile);
        return;
      }
      const interest = attention * (1 - smoothstep(distance, 3.8, 7.5));
      smile = damp(smile, 0.4 + interest * 0.36 + ease, 4, dt);
      expression(blink, smile, 0.06);
    },
    dispose() {
      disposed = true;
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      release(model);
    },
  };
}

export async function loadPerson(file: Actor, signal: AbortSignal) {
  const [{ GLTFLoader }, response, { addLipShapes }] = await Promise.all([
    import("three/addons/loaders/GLTFLoader.js"),
    fetch(import.meta.env.BASE_URL + "guide/" + file + ".glb", { signal }),
    import("../people/lipShapes"),
  ]);
  if (!response.ok || signal.aborted) return;
  const gltf = await new GLTFLoader().parseAsync(
    await response.arrayBuffer(),
    "",
  );
  if (signal.aborted) {
    release(gltf.scene);
    return;
  }
  // Newer models already embed their speech targets.
  addLipShapes(gltf.scene, file);
  dress(gltf.scene, file);
  return gltf;
}

export function mountGuide(
  scene: T.Object3D,
  redraw: () => void,
  inClass = false,
  id: StaffId = "guide",
  stand?: Stand & { actor: ClassroomActor },
  escort = false,
) {
  const request = new AbortController();
  let started = false;
  let shown = true;
  let level = speechCues();
  let guide: ReturnType<typeof prepare> | undefined;
  async function load() {
    const gltf = await loadPerson(
      stand?.actor ?? staffActors[id],
      request.signal,
    );
    if (!gltf) return;
    if (request.signal.aborted) return release(gltf.scene);
    guide = prepare(gltf, inClass || !!stand, id, stand, escort);
    if (!guide) return;
    guide.visible(shown);
    guide.speak(level);
    scene.add(gltf.scene);
    redraw();
  }
  return {
    id: stand ? ("class-guide" as const) : id,
    place: stand ? ("room" as const) : staffSpots[id].place,
    get position() {
      return guide?.position;
    },
    get ready() {
      return !!guide;
    },
    lead(...args: Parameters<NonNullable<typeof guide>["lead"]>) {
      guide?.lead(...args);
    },
    speak(amount: Speech) {
      level = amount;
      guide?.speak(level);
    },
    visible(show: boolean) {
      if (shown === show) return;
      shown = show;
      guide?.visible(show);
      redraw();
    },
    draw(time: number, eye: T.Vector3, animation: boolean, grip?: Grip) {
      if (!shown) return;
      if (!started && !request.signal.aborted) {
        started = true;
        // The campus stays usable if this optional model is unavailable.
        void load().catch(() => {});
      }
      guide?.draw(time, eye, animation, grip);
    },
    dispose() {
      request.abort();
      guide?.dispose();
      guide = undefined;
    },
  };
}
