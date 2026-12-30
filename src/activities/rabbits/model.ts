import { routine } from "../../content/en/rabbits";

export const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;
export type Task = keyof typeof routine;
export type Care = {
  hay: boolean;
  water: boolean;
  clean: boolean;
  gateOpen?: boolean;
  nearGate?: boolean;
};
export const caredFor: Care = { hay: true, water: true, clean: true };
export const plan = (day: number): Task[] => [
  "watch",
  "clean",
  ...(day === 4 ? ["deep" as const] : []),
  "water",
  "hay",
  "wash",
];
export type Log = Partial<Record<number, Task[]>>;
export const isDone = (log: Log, day: number) =>
  plan(day).every((task) => log[day]?.includes(task));
export function record(log: Log, day: number, task: Task): Log {
  const tasks = plan(day);
  const done = log[day] ?? [];
  if (!days[day] || !tasks.includes(task) || done.includes(task)) return log;
  if (!done.includes("watch") && task !== "watch") return log;
  if (task === "wash" && done.length !== tasks.length - 1) return log;
  if (task === "deep" && !done.includes("clean")) return log;
  return { ...log, [day]: [...done, task] };
}

export const pigments = ["Black", "Brown"] as const;
export type Pigment = (typeof pigments)[number];
// Fictional independent records. The line on the ruler reads to 1 mm.
export const sample: readonly { mm: number; pigment: Pigment }[] = [
  { mm: 86, pigment: "Brown" },
  { mm: 109, pigment: "Black" },
  { mm: 95, pigment: "Black" },
  { mm: 76, pigment: "Brown" },
  { mm: 112, pigment: "Brown" },
  { mm: 93, pigment: "Black" },
  { mm: 105, pigment: "Black" },
  { mm: 83, pigment: "Black" },
];
export const genotypes = ["BB", "Bb", "bb"] as const;
export type Genotype = (typeof genotypes)[number];
export function inheritance(a: Genotype, b: Genotype) {
  return [...a].flatMap((x) =>
    [...b].map((y) => (x === "b" && y === "B" ? "Bb" : x + y)),
  );
}
// Sampled populations of 20 individuals each, unrelated to the 8 measurements.
export const generations = [
  { BB: 9, Bb: 10, bb: 1 },
  { BB: 8, Bb: 8, bb: 4 },
  { BB: 9, Bb: 7, bb: 4 },
  { BB: 6, Bb: 9, bb: 5 },
  { BB: 4, Bb: 10, bb: 6 },
];
export function frequency({ BB, Bb, bb }: (typeof generations)[number]) {
  const copies = 2 * bb + Bb;
  const total = 2 * (BB + Bb + bb);
  return { copies, total, percent: (100 * copies) / total };
}
