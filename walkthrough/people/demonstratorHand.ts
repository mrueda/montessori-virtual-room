import * as T from "three";
import { release } from "../school/guide";
import { costumes, type ClassroomActor } from "./cast";

export type Skin = ClassroomActor;
type Gesture = "pinch" | "point" | "hold";

// Angular targets in the hand's local frame. Oppose the thumb and flex
// each phalanx independently as the finger pads approach the material.
type Bend = [
  spread: number,
  roll: number,
  knuckle: number,
  middle: number,
  tip: number,
  opening: number,
];
const digits = ["Index", "Middle", "Thumb", "Ring", "Pinky"];
const bends: Record<Gesture, Bend[]> = {
  pinch: [
    [-0.26, -0.034, 0.657, 1.027, 0.18, 0.11],
    [0.056, 0.5, 0.743, 1.233, 0.1, 0.11],
    [-0.049, -2.24, 0.728, 0.076, 0.02, 0.14],
    [0.12, 0.19, 0.59, 1.24, 0.45, 0.16],
    [0.2, 0.29, 0.6, 1.1, 0.4, 0.14],
  ],
  hold: [
    [0.216, 0.129, 0.311, 0.647, 0.335, 0.1],
    [0.302, 0.179, 0.193, 1.195, 0.238, 0.1],
    [-0.147, -2.474, 1.346, 0.374, 0.156, -0.12],
    [0.12, 0.19, 0.55, 1.47, 0.63, 0.05],
    [0.2, 0.29, 0.53, 1.21, 0.48, 0.05],
  ],
  point: [
    [-0.24, 0, 0.32, 0.12, 0.1, 0],
    [0.04, 0.17, 0.92, 1.7, 0.94, 0.03],
    [-0.32, -1.66, 0.32, 0.36, 0.55, 0.04],
    [0.08, 0.15, 0.91, 1.62, 0.85, 0.06],
    [0.12, 0.22, 0.86, 1.48, 0.72, 0.05],
  ],
};

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const handFrame = new T.Quaternion().setFromRotationMatrix(
  new T.Matrix4().makeBasis(v(0, 0, 1), v(0, -1), v(1)),
);
const orient = (x: number, y: number, z: number) =>
  new T.Quaternion()
    .setFromEuler(new T.Euler(x, y, z, "YXZ"))
    .multiply(handFrame);
// Position the wrist relative to a fixed contact point, in metres.
const frames = {
  pinch: {
    wrist: v(-0.013, 0.0791, -0.09627),
    hand: orient(0.1435, -0.01, -0.1904),
  },
  hold: {
    wrist: v(-0.02839, 0.1, -0.06534),
    hand: orient(0.4248, 0.31, -0.063),
  },
  point: {
    wrist: v(-0.07675, 0.09925, -0.12177),
    hand: orient(0.36, 0.42, -0.49),
  },
};

const rise = 0.06;
// The rig's wrist and elbow are 240 mm apart. A ribbed cuff covers the
// forearm mesh, then the fabric fades around the elbow from every angle.
function sleeve(skin: Skin) {
  // Short sleeves leave more of the forearm visible. Both cuffs must
  // enclose the cut at 174 mm, including when a hand tilts a pitcher.
  const short = skin !== "mia" && skin !== "clara";
  const profile = short
    ? [
        [26, 140, 0.64],
        [44, 140, 0.86],
        [48, 142, 1],
        [49, 146, 0.94],
        [49, 148, 0.78],
        [50, 151, 1],
        [51, 169, 1],
        [52, 193, 0.98],
        [53, 217, 1],
        [54, 243, 1],
        [55, 270, 1],
      ]
    : [
        [16, 68, 0.55],
        [32, 68, 0.74],
        [36, 69, 0.94],
        [37, 71, 1],
        [37, 74, 0.96],
        [36, 75, 0.79],
        [37, 76, 1],
        [39, 103, 1],
        [39, 105, 0.81],
        [38, 106, 0.7],
        [38, 107, 0.78],
        [42, 110, 0.94],
        [46, 116, 1],
        [47, 124, 1],
        [46, 133, 0.94],
        [48, 145, 1],
        [50, 165, 1],
        [51, 179, 0.98],
        [52, 195, 1],
        [52, 214, 1],
        [51, 230, 0.97],
        [52, 245, 1],
        [53, 258, 1],
        [54, 270, 1],
      ];
  const segments = 72;
  const geometry = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r / 1000, y / 1000)),
    segments,
  );
  const position = geometry.attributes.position;
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const [, height, shade] = profile[i % profile.length];
    const a = (2 * Math.PI * Math.floor(i / profile.length)) / segments;
    const seam = height < (short ? 151 : 108);
    const fold = seam
      ? 0.006 * Math.cos(32 * a)
      : 0.03 * Math.sin(7 * a + 0.009 * height) +
        0.014 * Math.cos(11 * a + 0.023 * height);
    position.setXYZ(
      i,
      position.getX(i) * (1 + fold),
      position.getY(i) + (seam ? 0 : 0.003 * Math.sin(3 * a)),
      position.getZ(i) * (0.96 + fold),
    );
    const light = shade * (1 + fold);
    // Keep the entire skinned forearm (through 174 mm) inside solid cloth.
    const opacity = 1 - T.MathUtils.smoothstep(height, 174, 270);
    colors.push(light, light, light, opacity);
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 4));
  geometry.computeVertexNormals();
  const cloth = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      color: costumes[skin].sleeve,
      vertexColors: true,
      roughness: 0.93,
      transparent: true,
      depthWrite: false,
    }),
  );
  cloth.rotation.x = -Math.PI / 2 + rise;
  cloth.receiveShadow = true;
  return cloth;
}

function articulation(model: T.Group, cloth: T.Mesh) {
  const bone = (name: string) => model.getObjectByName("Right" + name)!;
  const arm = bone("ForeArm"),
    palm = bone("Hand");
  const fingers = digits.map((name) =>
    [1, 2, 3].map((i) => bone("Hand" + name + i)),
  );
  const bind = palm.quaternion.clone().invert();
  const axis = v(),
    forward = v(0, -Math.sin(rise), Math.cos(rise));
  const align = new T.Quaternion();
  return function pose(grip: number, kind: Gesture) {
    const { wrist, hand } = frames[kind];
    const open = 1 - T.MathUtils.clamp(grip, 0, 1);
    // Keep the forearm aligned with the sleeve and let the wrist bend.
    const q = arm.quaternion.copy(hand).multiply(bind);
    axis.set(1, 0, 0).applyQuaternion(q);
    q.premultiply(align.setFromUnitVectors(axis, forward));
    arm.position.copy(palm.position).applyQuaternion(q).negate().add(wrist);
    palm.quaternion.copy(q).invert().multiply(hand);
    cloth.position.copy(wrist);
    for (let i = 0; i < fingers.length; i++) {
      const [base, middle, tip] = fingers[i];
      const [s, r, k, m, t, o] = bends[kind][i];
      base.rotation.set(r, s, k - o * open, "ZYX");
      middle.rotation.z = m - o * open;
      tip.rotation.z = t;
    }
  };
}

/** A first-person right hand. Position the root at the knob, the centre
 * of the wider hold or the index fingertip. A grip of 1 closes the hand. */
export async function createHand(skin: Skin, signal: AbortSignal) {
  const [{ GLTFLoader }, response] = await Promise.all([
    import("three/addons/loaders/GLTFLoader.js"),
    fetch(import.meta.env.BASE_URL + "guide/right-hand.glb", { signal }),
  ]);
  if (!response.ok) throw new Error("Unable to load the demonstration hand");
  const { scene: model } = await new GLTFLoader().parseAsync(
    await response.arrayBuffer(),
    "",
  );
  if (signal.aborted) {
    release(model);
    signal.throwIfAborted();
  }
  const mesh = model.getObjectByName("Hand") as T.SkinnedMesh<
    T.BufferGeometry,
    T.MeshStandardMaterial
  >;
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = true;
  if (skin === "teacher")
    mesh.material.color.setRGB(0.658881, 0.616505, 0.49237);
  if (skin === "anna") mesh.material.color.setRGB(0.924753, 0.994859, 1);
  const root = new T.Group();
  const cloth = sleeve(skin);
  model.add(cloth);
  model.rotation.y = Math.PI + 0.23;
  root.add(model);
  const pose = articulation(model, cloth);
  pose(0, "pinch");
  return { root, pose, dispose: () => release(root) };
}
