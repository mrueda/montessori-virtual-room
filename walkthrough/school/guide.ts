import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { shade } from "../textures";

export const guideSpot = { x: -1.87, z: 11.6 };

// Blend a small turn towards the visitor into the recorded performance.
// The eyes find the visitor first, then relax as the head catches up.
function gaze(model: T.Group) {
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
  const { clamp, damp, smoothstep } = T.MathUtils;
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
    update(eye: T.Vector3, dt: number) {
      pose.copy(head.quaternion);
      const distance = Math.max(
        0.1,
        Math.hypot(eye.x - model.position.x, eye.z - model.position.z),
      );
      const attention =
        smoothstep((eye.z - model.position.z) / distance, 0, 0.4) *
        (1 - smoothstep(distance, 8, 13));
      head.worldToLocal(target.copy(eye)).sub(centre);
      const x = target.dot(right);
      const y = target.dot(up);
      const z = Math.max(0.05, target.dot(forward));
      const yaw = Math.atan2(x, z) * attention;
      const pitch = Math.atan2(y, Math.hypot(x, z)) * attention;
      turn = damp(turn, clamp(yaw * 0.73, -0.5, 0.5), 5, dt);
      tilt = damp(tilt, clamp(pitch * 0.65, -0.16, 0.15), 5, dt);
      glance = damp(glance, clamp(yaw - turn, -0.22, 0.22), 14, dt);
      lift = damp(lift, clamp(pitch - tilt, -0.12, 0.12), 14, dt);
      head.quaternion.multiply(offset.setFromAxisAngle(up, turn));
      head.quaternion.multiply(offset.setFromAxisAngle(right, -tilt));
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

function prepare({ scene: model, animations }: GLTF, inClass: boolean) {
  const mixer = new T.AnimationMixer(model);
  const idleClip = T.AnimationClip.findByName(animations, "Idle");
  const waveClip = T.AnimationClip.findByName(animations, "Wave");
  if (!idleClip || !waveClip) {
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
  for (const clip of [idleClip, waveClip])
    clip.tracks = clip.tracks.filter(
      (t) => !t.name.startsWith("Bip01_") && !t.name.endsWith("Eye.quaternion"),
    );
  const idle = mixer.clipAction(idleClip);
  const wave = mixer.clipAction(waveClip);
  wave.setLoop(T.LoopOnce, 1);
  if (inClass) {
    model.position.set(-1.85, 0.005, 0.53);
    model.rotation.y = -0.5;
  } else {
    model.position.set(guideSpot.x, 0.011, guideSpot.z);
    model.rotation.y = 0.17;
  }
  const face: T.SkinnedMesh[] = [];
  model.traverse((mesh) => {
    if (!(mesh instanceof T.SkinnedMesh)) return;
    mesh.receiveShadow = true;
    if (mesh.morphTargetDictionary) face.push(mesh);
    if (mesh.name === "Top_shirt") mesh.material.color.set("#9acdc0");
    if (mesh.name === "Trousers") mesh.material.color.set("#38485b");
    if (mesh.name === "Hair") mesh.material.alphaTest = 0.08;
  });
  // The school caches its shadow map. Keep a soft contact shadow at the
  // feet without redrawing the entire building for each animated frame.
  const contact = new T.Mesh(
    new T.PlaneGeometry(0.94, 0.63),
    new T.MeshBasicMaterial({
      map: shade(),
      transparent: true,
      opacity: 0.79,
      depthWrite: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(-0.04, -0.002, -0.025);
  model.add(contact);

  function expression(blink: number, smile: number) {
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
      weights[keys.browInnerUp] = 0.09;
    }
  }
  idle.play();
  mixer.update(0);
  expression(0, 0.75);
  const focus = gaze(model);

  let greeted = inClass;
  let arrival = 0;
  let nextBlink = 3.2;
  let last: number | undefined;
  return {
    draw(time: number, eye: T.Vector3, animation: boolean) {
      if (!animation) {
        // Looking away pauses the pose and its clock. A visitor returning
        // to the entrance should not restart the greeting or skip ahead.
        last = undefined;
        return;
      }
      if (last !== undefined && Math.floor(time * 30) === Math.floor(last * 30))
        return;
      const dt = last === undefined ? 0 : Math.min(0.1, time - last);
      last = time;
      const dx = eye.x - model.position.x;
      const dz = eye.z - model.position.z;
      if (!greeted) {
        arrival = dz > 0 && dx * dx + dz * dz <= 10 ** 2 ? arrival + dt : 0;
        if (arrival >= 0.45) {
          greeted = true;
          wave.play();
        }
      }
      // Blend into the lifted hand and back to the resting pose once lowered.
      const weight = wave.isRunning()
        ? T.MathUtils.smoothstep(wave.time, 0, 0.65) *
          (1 - T.MathUtils.smoothstep(wave.time, 3.25, 4.2))
        : 0;
      idle.setEffectiveWeight(1 - weight);
      wave.setEffectiveWeight(weight);
      focus.restore();
      mixer.update(dt);
      focus.update(eye, dt);
      const blink = Math.max(0, 1 - Math.abs(mixer.time - nextBlink) / 0.11);
      if (mixer.time > nextBlink + 0.11)
        nextBlink = mixer.time + 2.8 + Math.random() * 2.7;
      expression(blink, 0.75 + weight * 0.21);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      release(model);
    },
  };
}

export async function loadPerson(
  file: "teacher" | "guide",
  signal: AbortSignal,
) {
  const [{ GLTFLoader }, response] = await Promise.all([
    import("three/addons/loaders/GLTFLoader.js"),
    fetch(import.meta.env.BASE_URL + "guide/" + file + ".glb", { signal }),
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
  return gltf;
}

export function mountGuide(
  scene: T.Scene,
  redraw: () => void,
  inClass = false,
) {
  const request = new AbortController();
  let started = false;
  let guide: ReturnType<typeof prepare> | undefined;
  async function load() {
    const gltf = await loadPerson("guide", request.signal);
    if (!gltf) return;
    if (request.signal.aborted) return release(gltf.scene);
    guide = prepare(gltf, inClass);
    if (!guide) return;
    scene.add(gltf.scene);
    redraw();
  }
  return {
    get ready() {
      return !!guide;
    },
    draw(time: number, eye: T.Vector3, animation: boolean) {
      if (!started && !request.signal.aborted) {
        started = true;
        // The entrance stays usable if this optional model is unavailable.
        void load().catch(() => {});
      }
      guide?.draw(time, eye, animation);
    },
    dispose() {
      request.abort();
      guide?.dispose();
      guide = undefined;
    },
  };
}
