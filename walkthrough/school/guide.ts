import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { costumes, type Actor, type ClassroomActor } from "../people/cast";
import { createBlink } from "../people/blink";
import { roomWalk, type Stand } from "./roomWalk";
import { createWalk, groundFeet } from "./walk";
import { createDoorReach } from "./doorReach";
import { shade } from "../textures";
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
  ella: {
    place: "hallway",
    x: 1.35,
    y: 0.006,
    z: 2.1,
    yaw: -0.48,
  },
  clara: {
    place: "yard",
    x: 1.22,
    y: 0.006,
    z: -14.1,
    yaw: -0.41,
  },
} as const;
export type StaffId = keyof typeof staffSpots;

export const guideSpot = staffSpots.guide;
type Grip = { target: T.Vector3; hand: "Left" | "Right"; reach: number };

// One soft body shadow plus a separate contact patch for each heel and toe.
// The school caches its shadow map. Move just these 20 vertices instead of
// invalidating the map or repainting a texture for each step.
function shoeShadows(model: T.Group) {
  const geometry = new T.BufferGeometry();
  const count = 5;
  const vertices = new T.BufferAttribute(new Float32Array(count * 12), 3);
  const colours = new T.BufferAttribute(
    new Float32Array(count * 16).fill(1),
    4,
  );
  const indices: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i < count * 4; i += 4) {
    indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
    uv.push(0, 0, 1, 0, 0, 1, 1, 1);
  }
  geometry.setIndex(indices);
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("position", vertices.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute("color", colours.setUsage(T.DynamicDrawUsage));
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 0.85);
  const shadow = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      map: shade(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.name = "Shoe shadows";
  model.add(shadow);

  function patch(
    index: number,
    centre: T.Vector3,
    along: T.Vector3,
    width: number,
    length: number,
    opacity: number,
  ) {
    for (let i = 0; i < 4; i++) {
      const u = (i & 1 ? 1 : -1) * width;
      const v = (i & 2 ? 1 : -1) * length;
      const j = index * 4 + i;
      vertices.setXYZ(
        j,
        centre.x + along.z * u + along.x * v,
        -0.002,
        centre.z - along.x * u + along.z * v,
      );
      colours.setW(j, opacity);
    }
  }
  const centre = new T.Vector3(-0.027, 0, -0.025);
  const along = new T.Vector3(0, 0, 1);
  patch(0, centre, along, 0.43, 0.34, 0.44);
  return (soles?: T.Vector3[]) => {
    if (!soles) return;
    for (let i = 0; i < soles.length; i += 2) {
      const heel = soles[i],
        toe = soles[i + 1];
      along.subVectors(toe, heel).setY(0).normalize();
      // The toe may still touch the floor as the heel rolls away.
      for (let j = 0; j < 2; j++) {
        centre.lerpVectors(heel, toe, j ? 0.82 : 0.04);
        const air = smoothstep(soles[i + j].y, 0.003, 0.097);
        patch(
          i + j + 1,
          centre,
          along,
          0.095 + 0.046 * air,
          0.14 + 0.03 * air,
          0.78 * (1 - air),
        );
      }
    }
    vertices.needsUpdate = colours.needsUpdate = true;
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
      chin: number,
    ) {
      pose.copy(head.quaternion);
      head.worldToLocal(target.copy(eye)).sub(centre);
      const x = target.dot(right);
      const y = target.dot(up);
      const z = Math.max(0.05, target.dot(forward));
      const yaw = Math.atan2(x, z) * attention;
      const pitch = Math.atan2(y, Math.hypot(x, z)) * attention;
      // Clara's chin rests against her fingers in Think. During that contact,
      // keep the recorded head pose and let the eyes follow the visitor.
      const freedom = 1 - chin;
      const maxTurn = followPassers ? 0.72 : 0.5;
      turn = damp(turn, clamp(yaw * 0.73, -maxTurn, maxTurn) * freedom, 5, dt);
      tilt = damp(tilt, clamp(pitch * 0.65, -0.16, 0.15) * freedom, 5, dt);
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
  const actor = stand?.actor ?? id;
  const look = costumes[actor];
  const olivia = actor === "guide";
  const mixer = new T.AnimationMixer(model);
  const idleClip = T.AnimationClip.findByName(animations, "Idle");
  const gestureClip =
    stand || id === "ella"
      ? null
      : T.AnimationClip.findByName(animations, olivia ? "Wave" : "Think");
  if (!idleClip || (olivia && !gestureClip)) {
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
  // Both legs descend from Spine in this rig. Use the same planted stance
  // through every blend while keeping Spine1, chest and arms animated.
  const stance =
    /^mixamorig(Hips|Spine|(Left|Right)(UpLeg|Leg|Foot|ToeBase))\./;
  for (const clip of [idleClip, gestureClip]) {
    if (!clip) continue;
    clip.tracks = clip.tracks.filter((track) => {
      if (
        track.name.startsWith("Bip01_") ||
        track.name.endsWith("Eye.quaternion")
      )
        return false;
      if (olivia || !stance.test(track.name)) return true;
      if (clip === idleClip) {
        const [name, property] = track.name.split(".");
        const bone = model.getObjectByName(name)!;
        if (property === "position") bone.position.fromArray(track.values);
        else bone.quaternion.fromArray(track.values);
      }
      return false;
    });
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
  let smile = olivia ? 0.75 : 0.54;
  expression(0, smile);
  const focus = gaze(model, !olivia);
  const moveFace = speechFace(model);
  let voice = speechCues();
  let conversational = 0;
  let talk: ReturnType<typeof import("./talk").createTalk> | undefined;
  // The escort's feet must be bound before ready can start the camera.
  // Otherwise the first few metres can play with only the standing pose.
  const walk = stand || escort ? createWalk(model, mixer) : undefined;
  const reach = escort ? createDoorReach(model) : undefined;
  const follow = stand && walk ? roomWalk(model, stand, walk.speed) : undefined;
  const shadow = shoeShadows(model);
  const align = walk ? undefined : groundFeet(model);
  const ground = () => shadow(walk ? walk.ground() : align?.(0));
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
  let greeted = inClass;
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
    ) {
      const amount = clamp(blend, 0, 1);
      changedStride ||=
        metres !== distance ||
        guidedStride !== amount ||
        model.rotation.y !== yaw;
      model.position.set(x, y, z);
      model.rotation.y = yaw;
      // The visitor may invite Olivia over while she is still waving.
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
      if (!animation && !firstLook && !changedStride) {
        // Looking away pauses the pose and its clock. A visitor returning
        // to the entrance should not restart the greeting or skip ahead.
        if (last !== undefined) expression(0, smile);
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
      walk?.blend(walking, metres ?? 0, animation ? dt : 0);
      const sin = Math.sin(model.rotation.y),
        cos = Math.cos(model.rotation.y);
      const dx = eye.x - model.position.x;
      const dz = eye.z - model.position.z;
      const distance = Math.max(0.1, Math.hypot(dx, dz));
      const front =
        olivia && !inClass && metres === undefined ? dz : dx * sin + dz * cos;
      const attention =
        smoothstep(front / distance, 0, 0.4) *
        (1 - smoothstep(distance, 8, 13));
      if (firstLook && !walking) {
        // Establish a settled pose even when reduced motion disables ticks.
        firstLook = false;
        focus.update(eye, 1, attention, 0, 0);
        return;
      }
      firstLook = false;
      if (!greeted) {
        const near = olivia
          ? dz > 0 && distance <= 10
          : attention > 0.7 && distance < (id === "ella" ? 5.85 : 4.75);
        arrival = near ? arrival + dt : 0;
        if (arrival >= 0.45) {
          greeted = true;
          greetingStart = mixer.time;
          gesture?.reset().play();
        }
      } else if (
        !inClass &&
        !olivia &&
        distance > 7 &&
        mixer.time > greetingStart + 13
      ) {
        // Only greet again after a visitor leaves and comes back.
        greeted = false;
        arrival = 0;
      }
      const t = mixer.time - greetingStart;
      const nod =
        id === "ella"
          ? 0.16 * (smoothstep(t, 0.16, 0.5) - smoothstep(t, 0.5, 0.94)) -
            0.022 * (smoothstep(t, 0.8, 1) - smoothstep(t, 1, 1.45))
          : 0;
      // Blend in while the arms are down and back to idle after the
      // recorded release. Clara finishes sooner when the visitor passes.
      const phase = gesture?.time ?? 0;
      const weight = !gesture?.isRunning()
        ? 0
        : olivia
          ? smoothstep(phase, 0, 0.65) * (1 - smoothstep(phase, 3.25, 4.2))
          : smoothstep(phase, 0, 0.95) * (1 - smoothstep(phase, 7.65, 8.95));
      if (id === "clara" && gesture)
        gesture.timeScale = damp(
          gesture.timeScale,
          1 + (1 - attention) * 0.35,
          3,
          dt,
        );
      idle.setEffectiveWeight((1 - weight) * (1 - walking));
      gesture?.setEffectiveWeight(weight * (1 - walking));
      talk?.blend(
        conversational < 0.005
          ? 0
          : conversational * (1 - weight) * (1 - walking),
      );
      focus.restore();
      reach?.restore();
      mixer.update(dt);
      ground();
      if (grip) reach?.apply(grip.target, grip.hand, grip.reach);
      const chin =
        id === "clara"
          ? smoothstep(phase, 1, 1.8) * (1 - smoothstep(phase, 6.55, 7.35))
          : 0;
      const accent =
        conversational *
        (0.048 * Math.sin(mixer.time * 2.52) + voice.emphasis * 0.043);
      focus.update(eye, dt, attention, nod + accent, chin);
      const blink = animation ? blinkAt(mixer.time) : 0;
      if (olivia) {
        expression(blink, 0.65 + weight * 0.21);
        return;
      }
      const interest = attention * (1 - smoothstep(distance, 3.8, 7.5));
      smile = damp(smile, 0.4 + interest * 0.36 + nod - chin * 0.24, 4, dt);
      expression(blink, smile, 0.06 + nod * 0.5 + chin * 0.1);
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
  const look = costumes[file];
  gltf.scene.traverse((part) => {
    if (!(part instanceof T.SkinnedMesh)) return;
    if (part.name === "Top_shirt" || part.name === "Top_tee")
      part.material.color.set(look.sleeve);
    if (part.name === "Trousers" && "trousers" in look)
      part.material.color.set(look.trousers);
  });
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
    const gltf = await loadPerson(stand?.actor ?? id, request.signal);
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
