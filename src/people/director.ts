import { topics } from "../content/en/assistant";

export type TopicId = keyof typeof topics;
export type Role = "guide" | "assistant";
export type Decision = { role: Role; topic: TopicId };
export type Director = {
  choose: (question: string, signal: AbortSignal) => Promise<Decision>;
};

export function isDecision(value: unknown): value is Decision {
  return (
    !!value &&
    typeof value === "object" &&
    "role" in value &&
    (value.role === "guide" || value.role === "assistant") &&
    "topic" in value &&
    typeof value.topic === "string" &&
    Object.hasOwn(topics, value.topic)
  );
}

// Specific interests take priority over an age or a general classroom visit.
const matches: [TopicId, RegExp][] = [
  [
    "math",
    /\b(math\w*|numbers?|count\w*|fractions?|addition|subtraction|quantit\w*|rods?)\b/i,
  ],
  [
    "help",
    /\b(help\w*|interven\w*|mistakes?|frustrat\w*|correct\w*|step in)\b/i,
  ],
  ["three", /\b(3|three|preschool\w*|pink tower|pour\w*|button\w*)\b/i],
  [
    "school",
    /\b(school\w*|classrooms?|rooms?|tours?|garden|adolescen\w*|ages?)\b/i,
  ],
];

export const scriptedDirector: Director = {
  async choose(question, signal) {
    signal.throwIfAborted();
    const topic =
      matches.find(([, pattern]) => pattern.test(question))?.[0] ?? "intro";
    return { topic, role: topic === "intro" ? "guide" : "assistant" };
  },
};
