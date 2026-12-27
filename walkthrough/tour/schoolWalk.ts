import type { StopId } from "../../src/content/en/tours";
import type { Pose } from "../school/layout";

type Walk = {
  from: [x: number, z: number];
  to: [x: number, z: number];
  camera: Pose;
  arrive: Pose;
  // Eye line to the presenter or material, in local metres.
  subject?: [x: number, y: number, z: number];
};

const elementary: Walk = {
  subject: [-2.36, 1.36, 1.43],
  from: [-0.17, 2.83],
  to: [-1.1, 1.34],
  camera: { x: 1.94, z: 4.34, yaw: -0.786, pitch: -0.318 },
  arrive: { x: -1.5, z: 4.34, yaw: -0.121, pitch: -0.268 },
};

// Positions are in local metres. Start far enough off the walking line to show
// Olivia’s stride, then frame the material above the captions as she turns.
export const schoolWalk: Partial<Record<StopId, Walk>> = {
  welcome: {
    from: [-0.8, 7.05],
    to: [-1.26, 4.65],
    camera: { x: 1.46, z: 8.05, yaw: -1.03, pitch: -0.324 },
    arrive: { x: 0.43, z: 6.62, yaw: -0.709, pitch: -0.188 },
  },
  nido: {
    subject: [-1.16, 0.88, 0.13],
    from: [2.81, 1.98],
    to: [0.07, 1.16],
    camera: { x: 2.12, z: 4.35, yaw: 0.28, pitch: -0.334 },
    arrive: { x: -0.18, z: 4.12, yaw: -0.125, pitch: -0.31 },
  },
  shapes: {
    subject: [-2.68, 1.22, 0.95],
    from: [0.26, 2.51],
    to: [-1.38, 1.07],
    camera: { x: -1.88, z: 4.33, yaw: 0.719, pitch: -0.322 },
    arrive: { x: -2.26, z: 4.27, yaw: 0.051, pitch: -0.27 },
  },
  cubes: {
    subject: [-0.5, 0.88, -0.73],
    from: [-1.73, 2.13],
    to: [-1.76, -0.88],
    camera: { x: 0.18, z: 4.05, yaw: -0.687, pitch: -0.319 },
    arrive: { x: -1.21, z: 3.28, yaw: 0.02, pitch: -0.334 },
  },
  coasts: elementary,
  halves: elementary,
  leaf: {
    subject: [2.076, 1.46, 0.98],
    from: [-0.49, 2.38],
    to: [0.83, 1.02],
    camera: { x: -2.16, z: 4.3, yaw: 0.695, pitch: -0.317 },
    arrive: { x: 1.5, z: 4.22, yaw: 0, pitch: -0.25 },
  },
  garden: {
    subject: [12.9, 0.55, -12.3],
    from: [10.33, -17.99],
    to: [13.85, -14.85],
    camera: { x: 7.21, z: -20.74, yaw: 2.364, pitch: -0.227 },
    arrive: { x: 10.68, z: -19.35, yaw: 2.7, pitch: -0.224 },
  },
};
