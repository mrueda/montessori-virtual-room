import * as T from "three";
import { createBlink } from "./blink";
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
  const relaxed = side === "Right" ? v(-0.2, -0.73, -1) : v(0.2, -0.73, -1);
  return (wrist: T.Vector3, angle: T.Quaternion, resting = false) => {
    upper.getWorldPosition(shoulder);
    line.subVectors(wrist, shoulder);
    const d = clamp(line.length(), Math.abs(a - b) + 0.001, a + b - 0.001);
    line.normalize();
    const along = (a * a - b * b + d * d) / (2 * d);
    const bend = Math.sqrt(Math.max(0, a * a - along * along));
    // Intersect the two reach spheres in a plane that keeps the elbow
    // out to the side and clear of the work.
    const bendTowards = resting ? relaxed : outside;
    pole
      .copy(bendTowards)
      .addScaledVector(line, -line.dot(bendTowards))
      .normalize();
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

// Two calibrated holds span the narrow knob and the white tablet ends.
// A cube uses the same finger poses, blended to its size.
type Curl = [
  spread: number,
  roll: number,
  base: number,
  middle: number,
  tip: number,
  open: number,
];
function fingers(bone: Bone) {
  function finger(name: string, narrow: Curl, wide: Curl) {
    const base = bone("RightHand" + name + "1");
    const middle = bone("RightHand" + name + "2");
    const tip = bone("RightHand" + name + "3");
    const angle = new T.Euler(),
      other = new T.Quaternion();
    const bend = (shape: Curl, open: number) =>
      angle.set(shape[1], shape[0], shape[2] - shape[5] * open, "ZYX");
    return (open: number, span: number) => {
      base.quaternion
        .setFromEuler(bend(narrow, open))
        .slerp(other.setFromEuler(bend(wide, open)), span);
      middle.rotation.z = lerp(
        narrow[3] - open * narrow[5],
        wide[3] - open * wide[5],
        span,
      );
      tip.rotation.z = lerp(narrow[4], wide[4], span);
    };
  }
  const curl = [
    finger(
      "Index",
      [-0.26, -0.034, 0.657, 1.027, 0.18, 0.11],
      [0.216, 0.129, 0.311, 0.647, 0.335, 0.1],
    ),
    finger(
      "Middle",
      [0.056, 0.5, 0.743, 1.233, 0.1, 0.11],
      [0.302, 0.179, 0.193, 1.195, 0.238, 0.1],
    ),
    finger(
      "Thumb",
      [-0.049, -2.24, 0.728, 0.076, 0.02, 0.14],
      [-0.147, -2.474, 1.346, 0.374, 0.156, -0.12],
    ),
    finger(
      "Ring",
      [0.12, 0.19, 0.59, 1.24, 0.45, 0.16],
      [0.12, 0.19, 0.55, 1.47, 0.63, 0.05],
    ),
    finger(
      "Pinky",
      [0.2, 0.29, 0.6, 1.1, 0.4, 0.14],
      [0.2, 0.29, 0.53, 1.21, 0.48, 0.05],
    ),
  ];
  return (grip: number, span: number) => {
    for (const move of curl) move(1 - grip, span);
  };
}

/** Targets in metres, relative to the centre of the mat or table. */
export function seatedGuide(
  gltf: GLTF,
  origin: T.Vector3,
  hold: "knob" | "tablet" | "cube" | "ball" = "knob",
) {
  const tablet = hold === "tablet",
    kneeling = hold === "ball",
    floor = kneeling || hold === "cube";
  const model = gltf.scene;
  const blinkAt = createBlink(floor ? 0.57 : 2.1);
  const bone: Bone = (name) => model.getObjectByName("mixamorig" + name)!;
  const hips = bone("Hips"),
    back = bone("Spine"),
    waist = bone("Spine1"),
    chest = bone("Spine2");
  const neck = bone("Neck"),
    head = bone("Head");
  const left = arm(bone, "Left"),
    right = arm(bone, "Right");
  const pinch = fingers(bone);
  const shapes: T.SkinnedMesh[] = [];
  model.traverse((part) => {
    if (!(part instanceof T.SkinnedMesh)) return;
    part.receiveShadow = true;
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
  // Both legs are children of Spine. Keep them planted and distribute
  // the reach through Spine1, Spine2 and Neck.
  hips.position
    .copy(origin)
    .add(
      kneeling
        ? v(0.035, 0.196, -0.352)
        : floor
          ? v(0.028, 0.109, -0.401)
          : v(0.076, -0.181, -0.672),
    );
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
    if (kneeling) {
      // Rest on the heels with the knees directly under the working hand.
      orient(thigh, 0.36, sign * 0.15, 0, kneeFrame);
      orient(leg, Math.PI + 0.053, sign * 0.052, 0, kneeFrame);
      orient(foot, 3.953, -sign * 0.096, 0, kneeFrame);
      continue;
    }
    if (floor) {
      // One shin crosses in front of the other. The knees sit higher
      // than the ankles with the feet tucked back under opposite thighs.
      const folded = kneeFrame
        .clone()
        .multiply(new T.Quaternion().setFromAxisAngle(worldX, -sign * 1.44));
      const resting = kneeFrame
        .clone()
        .multiply(new T.Quaternion().setFromAxisAngle(worldX, -sign * 0.57));
      const front = side === "Right";
      orient(
        thigh,
        front ? -0.075 : -0.128,
        sign * (front ? 0.718 : 0.795),
        0,
        resting,
      );
      const cross = front ? 1.39 : -1.87;
      orient(leg, front ? 0.212 : 0.252, cross, 0, folded);
      orient(foot, 0.15, cross - sign * 1.06, 0, folded);
      continue;
    }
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
  const farHand = (
    kneeling
      ? v(0.19, 0.205, -0.106)
      : floor
        ? v(0.307, 0.229, -0.189)
        : v(0.37, 0.04, -0.343)
  ).add(origin);
  const farAngle = new T.Quaternion()
    .setFromEuler(new T.Euler(0, -0.59, -0.1, "YXZ"))
    .multiply(handFrame);
  const nearRest = (
    kneeling
      ? v(-0.125, 0.212, -0.128)
      : floor
        ? v(-0.221, 0.218, -0.158)
        : v(-0.173, 0.055, -0.34)
  ).add(origin);
  const farRest = (
    kneeling
      ? v(0.174, 0.199, -0.102)
      : floor
        ? v(0.299, 0.229, -0.174)
        : v(0.305, 0.055, -0.34)
  ).add(origin);
  const restAngle = (sign: number) =>
    new T.Quaternion()
      .setFromEuler(
        new T.Euler(
          floor ? 0.27 : 0.12,
          sign * (kneeling ? 0.43 : floor ? 0.89 : 0.51),
          -0.07 * sign,
          "YXZ",
        ),
      )
      .multiply(handFrame);
  const rightRest = restAngle(1),
    leftRest = restAngle(-1);
  const inviting = new T.Quaternion()
    .setFromEuler(new T.Euler(-0.2, 0.68, 0.94, "YXZ"))
    .multiply(handFrame);
  const target = v(),
    offset = v(),
    look = v();
  const wideView = (floor ? v(-0.31, 0.9, 1.18) : v(0.27, 0.59, 1.04)).add(
    origin,
  );
  // Eyes and palms share the same local forward and up axes in this rig.
  const eyeFrame = handFrame;
  const gripFrame = (wide: boolean) =>
    new T.Quaternion()
      .setFromEuler(
        wide
          ? new T.Euler(0.4248, 0.31, -0.063, "YXZ")
          : new T.Euler(0.1435, -0.01, -0.1904, "YXZ"),
      )
      .multiply(handFrame);
  const narrowFrame = gripFrame(false),
    wideFrame = gripFrame(true);
  const narrowContact = v(0.013, -0.0791, 0.09627),
    wideContact = v(0.02839, -0.1, 0.06534);
  return (
    timeSeconds: number,
    piece: T.Vector3,
    grip: number,
    yawOfPiece = 0,
    focus = piece,
    span = tablet ? 1 : 0,
  ) => {
    const across = smoothstep(piece.x, -0.14, 0.245);
    const reach = clamp((piece.z + 0.126) / 0.171, 0, 1);
    const addressing = model.userData.addressViewer === true;
    const time = addressing
      ? Number(model.userData.idleSeconds ?? 0)
      : timeSeconds;
    const breath = Math.sin(time * 1.52);
    const emphasis = Number(model.userData.emphasis ?? 0);
    const glance = addressing
      ? smoothstep(time % 8.2, 3.8, 4.52) - smoothstep(time % 8.2, 5.23, 6.35)
      : 0;
    const lean = addressing
      ? (kneeling ? 0.219 : floor ? 0.282 : 0.16) +
        0.022 * breath +
        0.076 * glance +
        emphasis * 0.02
      : kneeling
        ? 0.62 + 0.96 * piece.z - 0.32 * piece.y
        : floor
          ? lerp(
              0.78 + 1.15 * (piece.z - 0.14),
              0.275,
              smoothstep(piece.y, 0.01, 0.52),
            )
          : 0.37 +
            0.22 * reach +
            0.11 * across +
            0.008 * Math.sin(timeSeconds * 1.52);
    const greeting = model.userData.greeting ?? 0;
    const turn = addressing
      ? (kneeling ? 0.145 : floor ? -0.175 : 0.045) +
        0.029 * Math.sin(time * 1.07) +
        (model.userData.shoulders ?? 0)
      : floor
        ? 0.53 * across - 0.07
        : 0.49 * across - 0.035;
    orient(waist, lean * 0.98, turn * 0.72, 0, spineFrame);
    orient(
      chest,
      lean,
      turn,
      addressing
        ? 0.016 * Math.sin(time * 1.23)
        : (floor ? 0.08 : 0.135) * (1 - across),
      spineFrame,
    );
    // In conversation, let the shoulders follow the glance. The eyes
    // take the last few degrees so the chin can stay slightly lowered.
    if (addressing) {
      target.copy(model.userData.viewer ?? wideView);
      target.lerp(offset.copy(origin).add(focus), glance * 0.79);
    } else target.copy(origin).add(focus);
    neck.getWorldPosition(offset);
    offset.y += 0.058;
    offset.z += 0.035;
    look.subVectors(target, offset);
    const yaw = clamp(Math.atan2(look.x, look.z), -0.94, 0.94);
    const pitch = addressing
      ? 0.092 +
        0.43 * glance +
        0.035 * Math.sin(time * 2.35) +
        0.048 * emphasis +
        0.135 * greeting +
        0.048 * Math.pow(Math.max(0, Math.sin(time * 3.1)), 4)
      : clamp(Math.atan2(-look.y, Math.hypot(look.x, look.z)), 0.14, 1.25);
    orient(neck, lerp(lean, pitch, 0.48), lerp(turn, yaw, 0.22), 0, spineFrame);
    orient(
      head,
      pitch - 0.02,
      yaw * 0.84,
      addressing ? -0.045 + 0.022 * Math.sin(time * 1.6) : -0.016,
      spineFrame,
    );
    for (const eye of eyeBones) {
      eye.getWorldPosition(offset);
      look.subVectors(target, offset);
      orient(
        eye,
        Math.atan2(-look.y, Math.hypot(look.x, look.z)),
        clamp(Math.atan2(look.x, look.z), yaw * 0.84 - 0.33, yaw * 0.84 + 0.33),
        0,
        eyeFrame,
      );
    }
    // While the assistant introduces the work, the guide waits with
    // her hands still. Her eyes follow the live clock, not the held pose.
    const blink = blinkAt(model.userData.idleSeconds ?? time);
    for (const mesh of shapes) {
      const key = mesh.morphTargetDictionary!;
      const w = mesh.morphTargetInfluences!;
      w[key.eyeBlinkLeft] = w[key.eyeBlinkRight] = blink;
      w[key.mouthSmileLeft] = w[key.mouthSmileRight] = 0.62;
      w[key.cheekSquintLeft] = w[key.cheekSquintRight] = 0.12;
    }
    if (addressing) {
      left(farRest, leftRest, true);
      // An open palm introduces the material, then settles before work.
      const phrase = model.userData.phraseTime ?? 0;
      const offer =
        smoothstep(phrase, 0.72, 1.81) - smoothstep(phrase, 2.38, 3.54);
      wrist.copy(nearRest);
      wrist.y += offer * 0.095;
      wrist.x += offer * 0.045;
      wrist.z += offer * (floor ? 0.147 : 0.082);
      right(wrist, hand.copy(rightRest).slerp(inviting, offer), true);
      pinch(0, 0.3);
      for (const digit of ["Index", "Middle", "Ring", "Pinky"]) {
        bone("RightHand" + digit + "1").rotation.z = 0.16;
        bone("RightHand" + digit + "2").rotation.z = 0.24;
      }
      return;
    }
    if (floor) left(farHand, leftRest, true);
    else left(farHand, farAngle);
    // Work back from the contact to the wrist. The calibrated local offset
    // stays constant as the hand rotates across the row or lifts a piece.
    if (tablet || floor) hand.setFromAxisAngle(worldY, yawOfPiece);
    else {
      const handYaw = 0.02 + 0.94 * smoothstep(piece.x, -0.26, 0.165);
      const lift = smoothstep(piece.y, 0.07, 0.198);
      const bend = -0.26 * lift * (1 - 0.42 * reach);
      hand.setFromEuler(euler.set(bend, handYaw, 0, "YXZ"));
    }
    offset.lerpVectors(narrowContact, wideContact, span).applyQuaternion(hand);
    wrist.copy(origin).add(piece).sub(offset);
    hand.multiply(frame.copy(narrowFrame).slerp(wideFrame, span));
    right(wrist, hand);
    pinch(grip, span);
  };
}
