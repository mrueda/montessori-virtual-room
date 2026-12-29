import type { StaffId } from "../school/guide";
import type { Presenter } from "../../src/content/en/presentations";

// A room keeps the same model for walking, conversation and demonstrations.
export const actors = {
  Sofia: "sofia",
  Mia: "mia",
  Aisha: "teacher",
  Ella: "ella",
  Anna: "anna",
  Olivia: "guide",
  Luca: "luca",
} as const satisfies Record<Presenter, string>;

export type ClassroomActor = (typeof actors)[Presenter];
// File names identify the rigs, independently of their jobs in the school.
export const escortActor = "clara" as const;
export type Actor = typeof escortActor | ClassroomActor;
export const staffActors = {
  guide: escortActor,
  luca: actors.Luca,
} as const satisfies Record<StaffId, Actor>;

// These colours follow the person into the hand close-ups. The classroom
// uses the same cloth for each full-length rig, even on a different stage.
export const costumes = {
  guide: { sleeve: "#296559", trousers: "#807366", phase: 0, rate: 1 },
  sofia: { sleeve: "#657455", trousers: "#334353", phase: 3.4, rate: 0.92 },
  mia: { sleeve: "#394959", trousers: "#a99c87", phase: 6.7, rate: 1.03 },
  teacher: { sleeve: "#b25d3e", trousers: "#444739", phase: 9.3, rate: 0.97 },
  ella: { sleeve: "#76929d", trousers: "#4b4136", phase: 11.2, rate: 0.94 },
  anna: { sleeve: "#e0d5c1", trousers: "#3d3431", phase: 14.1, rate: 0.99 },
  clara: { sleeve: "#a58768", trousers: "#3e3935", phase: 1.8, rate: 1.04 },
  luca: { sleeve: "#b5cbda", trousers: "#34404d", phase: 7.7, rate: 0.96 },
} as const satisfies Record<
  Actor,
  { sleeve: string; trousers: string; phase: number; rate: number }
>;
