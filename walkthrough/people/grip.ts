import * as T from "three";
import type { Bone } from "./arm";
export type Gesture = "pinch" | "point" | "hold";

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
export const digits = ["Index", "Middle", "Thumb", "Ring", "Pinky"];
export const bends: Record<Gesture, Bend[]> = {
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
export const handFrame = new T.Quaternion().setFromRotationMatrix(
  new T.Matrix4().makeBasis(v(0, 0, 1), v(0, -1), v(1)),
);
const orient = (x: number, y: number, z: number) =>
  new T.Quaternion()
    .setFromEuler(new T.Euler(x, y, z, "YXZ"))
    .multiply(handFrame);
// Position the wrist relative to a fixed contact point, in metres.
export const frames = {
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

export type Wrist = {
  roll?: number;
  pitch?: number;
  point?: number;
};
export type Support = Wrist & {
  at: T.Vector3;
  use: number;
  yaw: number;
  grip: number;
  span: number;
};
export type Hands = {
  left?: Support;
  right?: Wrist;
  lean?: number;
  sway?: number;
};

// Mirror local finger rotations about the hand's XY plane. The tips span
// 14 mm for a knob and 80 mm for a wide tablet. Wrist offsets are measured
// from the centre of contact, so turning a piece doesn't slide the grip.
export function contactHand(
  bone: Bone,
  side: "Right" | "Left",
  solve: ReturnType<typeof import("./arm").arm>,
) {
  const sign = side === "Left" ? -1 : 1;
  const joints = digits.map((name) =>
    [1, 2, 3].map((i) => {
      const part = bone(side + "Hand" + name + i);
      return { part, rest: part.quaternion.clone() };
    }),
  );
  const { lerp } = T.MathUtils;
  const euler = new T.Euler();
  const temp = new T.Quaternion(),
    frame = new T.Quaternion();
  const orientation = new T.Quaternion(),
    rotation = new T.Quaternion();
  const offset = v(),
    wrist = v();
  function curl(grip: number, span: number, point = 0, use = 1) {
    const open = 1 - grip;
    const bend = (shape: Bend) =>
      euler.set(
        sign * shape[1],
        sign * shape[0],
        shape[2] - shape[5] * open,
        "ZYX",
      );
    for (let i = 0; i < joints.length; i++) {
      const [base, middle, tip] = joints[i];
      const a = bends.pinch[i],
        b = bends.hold[i],
        c = bends.point[i];
      base.part.quaternion
        .setFromEuler(bend(a))
        .slerp(temp.setFromEuler(bend(b)), span);
      if (point) base.part.quaternion.slerp(temp.setFromEuler(bend(c)), point);
      middle.part.rotation.z = lerp(
        lerp(a[3] - open * a[5], b[3] - open * b[5], span),
        c[3] - open * c[5],
        point,
      );
      tip.part.rotation.z = lerp(lerp(a[4], b[4], span), c[4], point);
      if (use < 1)
        for (const { part, rest } of joints[i])
          part.quaternion.slerp(rest, 1 - use);
    }
  }
  return {
    restore() {
      for (const joint of joints)
        for (const { part, rest } of joint) part.quaternion.copy(rest);
    },
    curl,
    pose(
      origin: T.Vector3,
      at: T.Vector3,
      grip: number,
      span: number,
      yaw: T.Quaternion | number,
      params?: Wrist & { use?: number },
      parked?: T.Vector3,
      rest?: T.Quaternion,
      fromKnee = false,
    ) {
      const { roll = 0, pitch = 0, point = 0, use = 1 } = params ?? {};
      if (typeof yaw === "number")
        orientation.setFromEuler(euler.set(pitch, yaw, roll, "ZXY"));
      else {
        orientation.copy(yaw);
        if (roll || pitch)
          orientation.premultiply(
            rotation.setFromEuler(euler.set(pitch, 0, roll, "ZXY")),
          );
      }
      offset
        .lerpVectors(frames.pinch.wrist, frames.hold.wrist, span)
        .lerp(frames.point.wrist, point);
      frame
        .copy(frames.pinch.hand)
        .slerp(frames.hold.hand, span)
        .slerp(frames.point.hand, point);
      if (sign === -1) {
        offset.x = -offset.x;
        // Reflections of the wrist's world X and the fingers' local Z.
        frame.multiply(inversePalm);
        frame.set(frame.x, -frame.y, -frame.z, frame.w).multiply(handFrame);
      }
      wrist.copy(origin).add(at).add(offset.applyQuaternion(orientation));
      orientation.multiply(frame);
      if (parked && rest && use < 1) {
        wrist.lerp(parked, 1 - use);
        wrist.y += Math.sin(Math.PI * use) * 0.065;
        orientation.slerp(rest, 1 - use);
      }
      solve(wrist, orientation, fromKnee ? 1 - use : false);
      curl(grip, span, point, use);
    },
  };
}
const inversePalm = handFrame.clone().invert();
