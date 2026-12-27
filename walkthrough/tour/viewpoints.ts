import { irrigationPose } from "../school/irrigation";
import type { StopId } from "../../src/content/en/tours";
import type { Destination, Pose } from "../school/layout";
import { schoolWalk } from "./schoolWalk";

// Keep all camera coordinates out of the narration scripts. Frame the
// subject just above centre, leaving the bottom of the view for captions.
const room = (
  age: Destination["age"],
  x: number,
  z: number,
  yaw: number,
  pitch: number,
) => ({
  destination: { age, place: "room" } as const,
  pose: { x, z, yaw, pitch },
});

function classroom(age: Destination["age"], stop: StopId) {
  return {
    destination: { age, place: "room" } as const,
    pose: schoolWalk[stop]!.arrive,
  };
}

export const viewpoints: Record<
  StopId,
  { destination: Destination; pose: Pose }
> = {
  welcome: {
    destination: { age: "3-6y", place: "hallway" },
    pose: { x: 0, z: 7.65, yaw: 0, pitch: -0.095 },
  },
  nido: classroom("0-18m", "nido"),
  shapes: classroom("18m-3y", "shapes"),
  cubes: classroom("3-6y", "cubes"),
  coasts: classroom("6-9y", "coasts"),
  halves: classroom("9-12y", "halves"),
  leaf: classroom("12-18y", "leaf"),
  movement: room("0-18m", -0.63, 2.45, -0.17, -0.24),
  table: room("18m-3y", 1.18, 0.64, 0.29, -0.58),
  tower: room("3-6y", -0.46, -1.32, -0.195, -0.43),
  map: room("6-9y", -0.77, 1.67, -0.44, -0.68),
  research: room("9-12y", -0.74, -0.73, -0.48, -0.21),
  rain: room("12-18y", 1.1, 0.72, 0.36, -0.29),
  garden: {
    destination: { age: "12-18y", place: "yard" },
    pose: { ...irrigationPose, z: -19.75, pitch: -0.14 },
  },
  transfer: room("18m-3y", -1.76, -1.43, -0.13, -0.46),
  cylinders: room("3-6y", -2.06, -0.73, 0.065, -0.19),
  pour: room("3-6y", 0.83, -1.39, 0.08, -0.16),
  rods: room("3-6y", -0.88, 2.82, -3.08, -0.37),
  pairs: room("3-6y", -0.86, 2.82, -3.05, -0.03),
  fractions: room("6-9y", 1.46, 1.18, 0.225, -0.56),
  frame: room("3-6y", 0.85, -1.33, 0.065, -0.47),
};
