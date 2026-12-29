import type { StopId } from "../../src/content/en/tours";
import {
  classroomThreshold,
  classroomExit,
  type Destination,
  type Pose,
} from "../school/layout";

type Point = [x: number, z: number];
type Walk = {
  entry?: "exit";
  via?: Point[];
  cameraVia?: Point[];
  from: Point;
  to: Point;
  camera: Pose;
  arrive: Pose;
  // Eye line to the presenter or material, in local metres.
  subject?: [x: number, y: number, z: number];
};

// Start at the jamb while the hall door is still open. Keep the camera
// across the aisle, clear of the swinging leaf and the guide's walking line.
function inside(
  age: Destination["age"],
): Pick<Walk, "from" | "entry" | "camera" | "via" | "cameraVia"> {
  const { x, id } = classroomExit(age);
  const side = Math.sign(x);
  const z = classroomThreshold + 0.08;
  // These two doors open between Clara and the centre aisle. Walk past
  // the handle before turning, with the camera initially facing the opening.
  const rightRoom = age === "18m-3y" || age === "6-9y";
  const eyeX = rightRoom ? 2.38 : side * 0.24;
  const eyeZ = rightRoom ? 0.98 : 2.28;
  const dx = x - eyeX;
  return {
    entry: id,
    from: [x, z],
    via: rightRoom
      ? [
          [2.56, 3.54],
          [2.12, 2.52],
          [1.35, 2.02],
        ]
      : age === "12-18y"
        ? [
            [x, 4.12],
            [side * 1.23, 2.84],
          ]
        : [
            [x - side * 0.15, 4.1],
            [side * 1.23, 2.84],
          ],
    camera: {
      x: eyeX,
      z: eyeZ,
      yaw: Math.atan2(dx, eyeZ - z),
      pitch: -Math.atan2(0.84, Math.hypot(dx, z - eyeZ)),
    },
    cameraVia: rightRoom
      ? [
          [0.47, 0.84],
          [-1.28, 1.95],
          [-1.92, 3.12],
        ]
      : [[-side * 1.83, 3.39]],
  };
}

const elementary = (age: "6-9y" | "9-12y"): Walk => ({
  subject: [-2.36, 1.36, 1.43],
  ...inside(age),
  to: [-1.1, 1.34],
  arrive: { x: -1.5, z: 4.34, yaw: -0.121, pitch: -0.268 },
});

// Positions are in local metres. Start far enough off the walking line to show
// Clara’s stride, then frame the material above the captions as she turns.
export const schoolWalk: Partial<Record<StopId, Walk>> = {
  welcome: {
    from: [-0.8, 7.05],
    to: [-1.26, 4.65],
    camera: { x: 1.46, z: 8.05, yaw: -1.03, pitch: -0.324 },
    arrive: { x: 0.43, z: 6.62, yaw: -0.709, pitch: -0.188 },
  },
  nido: {
    subject: [-1.16, 0.93, 0.14],
    ...inside("0-18m"),
    cameraVia: [
      [-0.93, 2.89],
      [-1.34, 3.73],
    ],
    to: [0.07, 1.16],
    arrive: { x: -0.18, z: 4.12, yaw: -0.125, pitch: -0.31 },
  },
  shapes: {
    subject: [-2.68, 1.22, 0.95],
    ...inside("18m-3y"),
    to: [-1.38, 1.07],
    arrive: { x: -2.26, z: 4.27, yaw: 0.051, pitch: -0.27 },
  },
  cubes: {
    subject: [-0.5, 0.95, -0.73],
    ...inside("3-6y"),
    via: [
      [2.28, 4.06],
      [1.01, 2.64],
      [-1.42, 1.06],
      [-1.78, 0.48],
    ],
    cameraVia: [
      [-1.42, 3.24],
      [-2.57, 3.7],
    ],
    to: [-1.76, -0.88],
    arrive: { x: -1.21, z: 3.28, yaw: 0.02, pitch: -0.334 },
  },
  coasts: elementary("6-9y"),
  halves: elementary("9-12y"),
  leaf: {
    subject: [2.076, 1.46, 0.98],
    ...inside("12-18y"),
    to: [0.83, 1.02],
    arrive: { x: 1.5, z: 4.22, yaw: 0, pitch: -0.25 },
  },
  garden: {
    subject: [12.9, 0.55, -12.3],
    from: [10.33, -17.99],
    via: [[11.4, -17.88]],
    to: [13.85, -14.85],
    camera: { x: 7.21, z: -20.74, yaw: 2.364, pitch: -0.227 },
    arrive: { x: 10.68, z: -19.35, yaw: 2.7, pitch: -0.224 },
  },
};
