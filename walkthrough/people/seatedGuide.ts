import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";

const { clamp, lerp, smoothstep } = T.MathUtils;
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const worldX = v(1);
const worldY = v(0, 1);
const worldZ = v(0, 0, 1);
const down = v(0, -1);
const handFrame = new T.Quaternion().setFromRotationMatrix(
  new T.Matrix4().makeBasis(worldZ, down, worldX),
);
type Bone = (name: string) => T.Object3D;

// The rig points its local X down each limb. All arm lengths come from the
// bind pose, so moving a knob never stretches the guide's forearm or hand.
function arm(bone: Bone, side: "Right" | "Left") {
  const upper = bone(side + "Arm");
  const fore = bone(side + "ForeArm");
  const hand = bone(side + "Hand");
  const a = fore.position.length(),
    b = hand.position.length();
  const shoulder = v(),
    line = v(),
    pole = v(),
    elbow = v();
  const humerus = v(),
    radius = v(),
    normal = v(),
    axis = v();
  const basis = new T.Matrix4();
  const rotation = new T.Quaternion();
  const inverse = new T.Quaternion();
  const set = (joint: T.Object3D, q: T.Quaternion) => {
    joint.parent!.getWorldQuaternion(inverse).invert();
    joint.quaternion.copy(inverse).multiply(q);
  };
  const aim = (joint: T.Object3D, direction: T.Vector3) => {
    axis.crossVectors(normal, direction);
    rotation.setFromRotationMatrix(basis.makeBasis(direction, axis, normal));
    set(joint, rotation);
  };
  const outside =
    side === "Right" ? v(-0.75, -0.17, -0.33) : v(0.71, -0.6, -0.53);
  return (wrist: T.Vector3, angle: T.Quaternion) => {
    upper.getWorldPosition(shoulder);
    line.subVectors(wrist, shoulder);
    const d = clamp(line.length(), Math.abs(a - b) + 0.001, a + b - 0.001);
    line.normalize();
    const along = (a * a - b * b + d * d) / (2 * d);
    const bend = Math.sqrt(Math.max(0, a * a - along * along));
    // Intersect the two reach spheres in a plane that keeps the elbow
    // out to the side and clear of the work.
    pole.copy(outside).addScaledVector(line, -line.dot(outside)).normalize();
    elbow
      .copy(shoulder)
      .addScaledVector(line, along)
      .addScaledVector(pole, bend);
    humerus.subVectors(elbow, shoulder).normalize();
    radius.subVectors(wrist, elbow).normalize();
    normal.crossVectors(radius, humerus).normalize();
    aim(upper, humerus);
    aim(fore, radius);
    set(hand, angle);
  };
}

// A three-finger hold. Each row gives the spread and flexion of one finger
// in the hand's local frame. The wide hold spans both ends of a tablet.
function fingers(bone: Bone, tablet: boolean) {
  function finger(
    name: string,
    spread: number,
    roll: number,
    mcp: number,
    pip: number,
    dip: number,
    open: number,
  ) {
    const base = bone("RightHand" + name + "1");
    const middle = bone("RightHand" + name + "2");
    const tip = bone("RightHand" + name + "3");
    return (grip: number) => {
      base.rotation.set(roll, spread, mcp - open * (1 - grip), "ZYX");
      middle.rotation.z = pip - open * (1 - grip);
      tip.rotation.z = dip;
    };
  }
  const curl = tablet
    ? [
        finger("Index", 0.216, 0.129, 0.311, 0.647, 0.335, 0.1),
        finger("Middle", 0.302, 0.179, 0.193, 1.195, 0.238, 0.1),
        finger("Thumb", -0.147, -2.474, 1.346, 0.374, 0.156, -0.12),
        finger("Ring", 0.12, 0.19, 0.55, 1.47, 0.63, 0.05),
        finger("Pinky", 0.2, 0.29, 0.53, 1.21, 0.48, 0.05),
      ]
    : [
        finger("Index", -0.26, -0.034, 0.657, 1.027, 0.18, 0.11),
        finger("Middle", 0.056, 0.5, 0.743, 1.233, 0.1, 0.11),
        finger("Thumb", -0.049, -2.24, 0.728, 0.076, 0.02, 0.14),
        finger("Ring", 0.12, 0.19, 0.59, 1.24, 0.45, 0.16),
        finger("Pinky", 0.2, 0.29, 0.6, 1.1, 0.4, 0.14),
      ];
  return (grip: number) => {
    for (const move of curl) move(grip);
  };
}

/** Positions and grip targets are in metres, relative to the tabletop centre. */
export function seatedGuide(
  gltf: GLTF,
  origin: T.Vector3,
  hold: "knob" | "tablet" = "knob",
) {
  const tablet = hold === "tablet";
  const model = gltf.scene;
  const bone: Bone = (name) => model.getObjectByName("mixamorig" + name)!;
  const hips = bone("Hips"),
    back = bone("Spine"),
    waist = bone("Spine1"),
    chest = bone("Spine2");
  const neck = bone("Neck"),
    head = bone("Head");
  const left = arm(bone, "Left"),
    right = arm(bone, "Right");
  const pinch = fingers(bone, tablet);
  const shapes: T.SkinnedMesh[] = [];
  model.traverse((part) => {
    if (!(part instanceof T.SkinnedMesh)) return;
    part.receiveShadow = true;
    if (part.name === "Top_tee") part.material.color.set("#dc9385");
    if (part.name === "Trousers") part.material.color.set("#474b58");
    if (part.name === "Hair") part.material.alphaTest = 0.07;
    if (part.morphTargetDictionary) shapes.push(part);
  });
  const eyeBones = [bone("LeftEye"), bone("RightEye")];
  const spineFrame = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(worldY, worldZ, worldX),
  );
  const inv = new T.Quaternion(),
    frame = new T.Quaternion(),
    euler = new T.Euler();
  function orient(
    joint: T.Object3D,
    pitch: number,
    yaw: number,
    roll: number,
    rest: T.Quaternion,
  ) {
    frame.setFromEuler(euler.set(pitch, yaw, roll, "YXZ")).multiply(rest);
    joint.parent!.getWorldQuaternion(inv).invert();
    joint.quaternion.copy(inv).multiply(frame);
  }
  // Both legs are children of Spine in this rig. Keep Spine fixed on
  // the chair and distribute the reach through Spine1, Spine2 and Neck.
  hips.position.copy(origin).add(v(0.076, -0.181, -0.672));
  orient(hips, 0.39, 0, 0, spineFrame);
  orient(back, 0.39, 0, 0, spineFrame);
  const kneeFrame = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(worldZ, worldY, v(-1)),
  );
  const shinFrame = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(down, worldZ, v(-1)),
  );
  for (const side of ["Right", "Left"]) {
    const sign = side === "Right" ? -1 : 1;
    const thigh = bone(side + "UpLeg"),
      leg = bone(side + "Leg"),
      foot = bone(side + "Foot");
    orient(thigh, -0.107, sign * 0.08, 0, kneeFrame);
    orient(leg, -0.06, sign * 0.08, 0, shinFrame);
    orient(foot, 0, sign * 0.1, 0, shinFrame);
  }
  // Use absolute resting angles so a guide reused for a second lesson
  // doesn't accumulate extra finger flexion.
  bone("LeftHandThumb1").rotation.z = -0.812;
  bone("LeftHandIndex1").rotation.z = 0.384;
  bone("LeftHandMiddle1").rotation.z = 0.309;
  bone("LeftHandRing1").rotation.z = 0.278;
  bone("LeftHandPinky1").rotation.z = 0.274;
  const wrist = v(),
    hand = new T.Quaternion();
  const farHand = v(0.37, 0.04, -0.343).add(origin);
  const farAngle = new T.Quaternion()
    .setFromEuler(new T.Euler(0, -0.59, -0.1, "YXZ"))
    .multiply(handFrame);
  const target = v(),
    offset = v(),
    look = v();
  // Eyes and palms share the same local forward and up axes in this rig.
  const eyeFrame = handFrame;
  const gripFrame = new T.Quaternion()
    .setFromEuler(
      tablet
        ? new T.Euler(0.4248, 0.31, -0.063, "YXZ")
        : new T.Euler(0.1435, -0.01, -0.1904, "YXZ"),
    )
    .multiply(handFrame);
  const contact = tablet
    ? v(0.02839, -0.1, 0.06534)
    : v(0.013, -0.0791, 0.09627);
  return (
    timeSeconds: number,
    piece: T.Vector3,
    grip: number,
    yawOfPiece = 0,
    focus = piece,
  ) => {
    const across = smoothstep(piece.x, -0.14, 0.245);
    const reach = clamp((piece.z + 0.126) / 0.171, 0, 1);
    const lean =
      0.37 +
      0.22 * reach +
      0.11 * across +
      0.008 * Math.sin(timeSeconds * 1.52);
    const turn = 0.49 * across - 0.035;
    orient(waist, lean * 0.98, turn * 0.72, 0, spineFrame);
    orient(chest, lean, turn, 0.135 * (1 - across), spineFrame);
    target.copy(origin).add(focus);
    neck.getWorldPosition(offset);
    offset.y += 0.058;
    offset.z += 0.035;
    look.subVectors(target, offset);
    const yaw = clamp(Math.atan2(look.x, look.z), -0.94, 0.94);
    const pitch = clamp(
      Math.atan2(-look.y, Math.hypot(look.x, look.z)),
      0.14,
      1.25,
    );
    orient(neck, lerp(lean, pitch, 0.48), lerp(turn, yaw, 0.22), 0, spineFrame);
    orient(head, pitch - 0.02, yaw * 0.84, -0.016, spineFrame);
    for (const eye of eyeBones) {
      eye.getWorldPosition(offset);
      look.subVectors(target, offset);
      orient(
        eye,
        Math.atan2(-look.y, Math.hypot(look.x, look.z)),
        Math.atan2(look.x, look.z),
        0,
        eyeFrame,
      );
    }
    const blink = Math.max(
      0,
      1 - Math.abs((timeSeconds % 4.17) - 2.85) / 0.115,
    );
    for (const mesh of shapes) {
      const key = mesh.morphTargetDictionary!;
      const w = mesh.morphTargetInfluences!;
      w[key.eyeBlinkLeft] = w[key.eyeBlinkRight] = blink;
      w[key.mouthSmileLeft] = w[key.mouthSmileRight] = 0.62;
      w[key.cheekSquintLeft] = w[key.cheekSquintRight] = 0.12;
    }
    left(farHand, farAngle);
    // Work back from the contact to the wrist. The calibrated local offset
    // stays constant as the hand rotates across the row or lifts a piece.
    if (tablet) hand.setFromAxisAngle(worldY, yawOfPiece);
    else {
      const handYaw = 0.02 + 0.94 * smoothstep(piece.x, -0.26, 0.165);
      const lift = smoothstep(piece.y, 0.07, 0.198);
      const bend = -0.26 * lift * (1 - 0.42 * reach);
      hand.setFromEuler(euler.set(bend, handYaw, 0, "YXZ"));
    }
    offset.copy(contact).applyQuaternion(hand);
    wrist.copy(origin).add(piece).sub(offset);
    hand.multiply(gripFrame);
    right(wrist, hand);
    pinch(grip);
  };
}
