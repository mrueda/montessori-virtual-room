import { handFrame, contactHand, type Hands } from "./grip";
import { arm, type Bone } from "./arm";
import { restTiming } from "./idle";
import * as T from "three";
import { createBlink } from "./blink";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";

const { clamp, lerp, smoothstep } = T.MathUtils;
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const worldX = v(1);
const worldY = v(0, 1);
const worldZ = v(0, 0, 1);
const down = v(0, -1);
/** Targets in metres, relative to the centre of the mat or table. */
export function seatedGuide(
  gltf: GLTF,
  origin: T.Vector3,
  hold: "knob" | "tablet" | "cube" | "ball" = "knob",
) {
  const tablet = hold === "tablet",
    ball = hold === "ball",
    floor = ball || hold === "cube";
  const model = gltf.scene;
  const blinkAt = createBlink(
    model.userData.blinkPhase ?? (floor ? 0.57 : 2.1),
  );
  const bone: Bone = (name) => model.getObjectByName("mixamorig" + name)!;
  const hips = bone("Hips"),
    back = bone("Spine"),
    waist = bone("Spine1"),
    chest = bone("Spine2");
  const neck = bone("Neck"),
    head = bone("Head");
  const left = arm(bone, "Left"),
    right = arm(bone, "Right");
  const pinch = contactHand(bone, "Right", right);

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
      ball
        ? v(0.035, 0.196, -0.352)
        : floor
          ? v(0.012, 0.204, -0.387)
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
    if (floor) {
      // Sit back on both heels, with the work clear of the knees. Both
      // shins run back along the mat and the toes extend behind the ankles.
      orient(thigh, 0.36, sign * (ball ? 0.15 : 0.19), 0, kneeFrame);
      orient(leg, Math.PI + 0.053, sign * 0.052, 0, kneeFrame);
      orient(foot, 3.953, -sign * 0.096, 0, kneeFrame);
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
  const steady = contactHand(bone, "Left", left);
  const wrist = v(),
    hand = new T.Quaternion();
  const farHand = (
    ball
      ? v(0.19, 0.205, -0.106)
      : floor
        ? v(0.198, 0.193, -0.16)
        : v(0.37, 0.04, -0.343)
  ).add(origin);
  const farAngle = new T.Quaternion()
    .setFromEuler(new T.Euler(0, -0.59, -0.1, "YXZ"))
    .multiply(handFrame);
  const nearRest = (
    ball
      ? v(-0.125, 0.212, -0.128)
      : floor
        ? v(-0.157, 0.195, -0.16)
        : v(-0.173, 0.055, -0.34)
  ).add(origin);
  const farRest = (
    ball
      ? v(0.174, 0.199, -0.102)
      : floor
        ? v(0.198, 0.193, -0.16)
        : v(0.305, 0.055, -0.34)
  ).add(origin);
  const restAngle = (sign: number) =>
    new T.Quaternion()
      .setFromEuler(
        new T.Euler(
          floor ? 0.27 : 0.12,
          sign * (floor ? 0.43 : 0.51),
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
  return (
    timeSeconds: number,
    piece: T.Vector3,
    grip: number,
    yawOfPiece = 0,
    focus = piece,
    span = tablet ? 1 : 0,
    hands?: Hands,
  ) => {
    const across = smoothstep(piece.x, -0.14, 0.245);
    // A guide reaching with the opposite hand turns the shoulders the
    // other way. Keep a little weight over the knees when both hands work.
    const support = hands?.left;
    const turnLeft = support
      ? smoothstep(-support.at.x, -0.21, 0.14) * support.use
      : 0;
    const forward = support
      ? Math.max(piece.z, lerp(-0.2, support.at.z, support.use))
      : piece.z;
    const reach = clamp((forward + 0.126) / 0.171, 0, 1);
    const addressing = model.userData.addressViewer === true;
    const time = addressing
      ? Number(model.userData.idleSeconds ?? 0)
      : timeSeconds;
    // Both people in a paired lesson have a live clock during introductions.
    // The close-up is driven purely by the demonstration timeline.
    const waiting = !addressing && model.userData.idleSeconds !== undefined;
    const idle = Number(model.userData.idleSeconds ?? 0);
    const { inhale, balance, glance: aside } = restTiming(idle);
    const breath = addressing || waiting ? inhale : Math.sin(time * 1.52);
    const emphasis = Number(model.userData.emphasis ?? 0);
    const glance = addressing
      ? Math.abs(restTiming(idle - 0.18).glance) *
        (1 - (model.userData.greeting ?? 0))
      : 0;
    const lean = addressing
      ? (ball ? 0.219 : floor ? 0.282 : 0.16) +
        0.022 * breath +
        0.076 * glance +
        emphasis * 0.02
      : ball
        ? 0.62 + 0.96 * piece.z - 0.32 * piece.y
        : floor
          ? lerp(
              1.16 + 1.05 * (forward - 0.14),
              0.325,
              smoothstep(piece.y, 0.08, 0.52),
            )
          : 0.37 +
            0.22 * reach +
            0.11 * across +
            (waiting ? 0.023 : 0.008) * breath;
    const greeting = model.userData.greeting ?? 0;
    const turn = addressing
      ? (ball ? 0.145 : floor ? -0.175 : 0.045) +
        0.065 * balance +
        0.028 * breath +
        (model.userData.shoulders ?? 0)
      : floor
        ? 0.53 * across - 0.07
        : 0.49 * across - 0.035 + (waiting ? 0.052 * balance : 0);
    const twist = turn - (addressing ? 0 : turnLeft * (floor ? 0.43 : 0.38));
    const bend = lean + (addressing ? 0 : (hands?.lean ?? 0));
    const sway = addressing ? 0 : (hands?.sway ?? 0);
    orient(
      waist,
      bend * 0.98,
      twist * 0.72,
      sway - 0.035 * balance,
      spineFrame,
    );
    orient(
      chest,
      bend,
      twist,
      addressing
        ? -0.048 * balance + 0.012 * breath
        : (floor ? 0.08 : 0.135) * (1 - across - turnLeft) +
            sway -
            0.032 * balance,
      spineFrame,
    );
    // In conversation, let the shoulders follow the glance. The eyes
    // take the last few degrees so the chin can stay slightly lowered.
    if (addressing) {
      target.copy(model.userData.viewer ?? wideView);
      target.lerp(offset.copy(origin).add(focus), glance * 0.79);
    } else {
      target.copy(origin).add(focus);
      if (waiting) target.x += 0.28 * Math.abs(aside);
    }
    neck.getWorldPosition(offset);
    offset.y += 0.058;
    offset.z += 0.035;
    look.subVectors(target, offset);
    const yaw = clamp(Math.atan2(look.x, look.z), -0.94, 0.94);
    const pitch = addressing
      ? 0.092 +
        0.43 * glance +
        0.027 * breath +
        0.048 * emphasis +
        0.135 * greeting +
        0.025 * Math.sin(time * 2.1) * emphasis
      : clamp(Math.atan2(-look.y, Math.hypot(look.x, look.z)), 0.14, 1.25);
    orient(
      neck,
      lerp(bend, pitch, 0.48),
      lerp(twist, yaw, 0.22),
      0,
      spineFrame,
    );
    orient(
      head,
      pitch - 0.02,
      yaw * 0.84,
      (addressing ? -0.025 : -0.016) + 0.062 * balance,
      spineFrame,
    );
    for (const eye of eyeBones) {
      eye.getWorldPosition(offset);
      look.subVectors(target, offset);
      orient(
        eye,
        clamp(
          Math.atan2(-look.y, Math.hypot(look.x, look.z)),
          pitch - 0.31,
          pitch + 0.36,
        ),
        clamp(Math.atan2(look.x, look.z), yaw * 0.84 - 0.33, yaw * 0.84 + 0.33),
        0,
        eyeFrame,
      );
    }
    // While the assistant introduces the work, the guide waits with
    // her hands still. Her eyes follow the live clock, not the held pose.
    const blink = blinkAt(model.userData.faceSeconds ?? time);
    for (const mesh of shapes) {
      const key = mesh.morphTargetDictionary!;
      const w = mesh.morphTargetInfluences!;
      w[key.eyeBlinkLeft] = w[key.eyeBlinkRight] = blink;
      w[key.mouthSmileLeft] = w[key.mouthSmileRight] =
        0.57 + 0.045 * inhale - 0.12 * glance;
      w[key.cheekSquintLeft] = w[key.cheekSquintRight] = 0.12;
    }
    if (addressing) {
      left(farRest, leftRest, true);
      // An open palm introduces the material, then settles before work.
      const phrase = model.userData.phraseTime ?? 0;
      const offer =
        smoothstep(phrase, 0.72, 1.81) - smoothstep(phrase, 2.38, 3.54);
      wrist.copy(nearRest);
      wrist.z += (1 - offer) * 0.014 * balance;
      wrist.y += offer * 0.095;
      wrist.x += offer * 0.045;
      wrist.z += offer * (floor ? 0.147 : 0.082);
      right(wrist, hand.copy(rightRest).slerp(inviting, offer), true);
      steady.restore();
      pinch.curl(0, 0.3);
      for (const digit of ["Index", "Middle", "Ring", "Pinky"]) {
        bone("RightHand" + digit + "1").rotation.z = 0.16;
        bone("RightHand" + digit + "2").rotation.z = 0.24;
      }
      return;
    }
    if (support && support.use > 0) {
      steady.pose(
        origin,
        support.at,
        support.grip,
        support.span,
        support.yaw,
        support,
        farHand,
        floor ? leftRest : farAngle,
        floor,
      );
    } else {
      steady.restore();
      left(farHand, floor ? leftRest : farAngle, floor);
    }
    // Work back from the contact to the wrist. The calibrated local offset
    // stays constant as the hand rotates across the row or lifts a piece.
    if (tablet || floor || hands) hand.setFromAxisAngle(worldY, yawOfPiece);
    else {
      const handYaw = 0.02 + 0.94 * smoothstep(piece.x, -0.26, 0.165);
      const lift = smoothstep(piece.y, 0.07, 0.198);
      const bend = -0.26 * lift * (1 - 0.42 * reach);
      hand.setFromEuler(euler.set(bend, handYaw, 0, "YXZ"));
    }
    pinch.pose(origin, piece, grip, span, hand, hands?.right);
  };
}
