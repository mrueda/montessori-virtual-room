import type { Presenter } from "../../src/content/en/presentations";

// A room keeps the same model for walking, conversation and demonstrations.
export const actors = {
  Sofia: "sofia",
  Mia: "mia",
  Aisha: "teacher",
  Ella: "ella",
  Anna: "anna",
  Clara: "clara",
} as const satisfies Record<Presenter, string>;

export type ClassroomActor = (typeof actors)[Presenter];
export type Actor = "guide" | ClassroomActor;

// The textured outfits already have their own colours. The sleeve tint is
// used in the close hand view and on the two neutral wardrobe meshes.
export const costumes = {
  guide: { sleeve: "#9acdc0", trousers: "#38485b", phase: 0, rate: 1 },
  sofia: { sleeve: "#78b690", phase: 3.4, rate: 0.92 },
  mia: { sleeve: "#e5b3a5", phase: 6.7, rate: 1.03 },
  teacher: { sleeve: "#dc9385", trousers: "#474b58", phase: 9.3, rate: 0.97 },
  ella: { sleeve: "#c8707b", phase: 11.2, rate: 0.94 },
  anna: { sleeve: "#91467b", phase: 14.1, rate: 0.99 },
  clara: { sleeve: "#383736", phase: 1.8, rate: 1.04 },
} as const satisfies Record<
  Actor,
  { sleeve: string; trousers?: string; phase: number; rate: number }
>;
