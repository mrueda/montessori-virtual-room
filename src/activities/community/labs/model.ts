import { organs, structures } from "../../../content/en/biology";
import type { LabId } from "../../../content/en/community";

type Organ = keyof typeof organs;
export type Structure = keyof typeof structures;
export const route: Organ[] = ["body", "ra", "rv", "lungs", "la", "lv", "body"];
export const parts = Object.keys(structures) as Structure[];
type Lens = "low" | "high" | "minus" | "plus";
export type Action = Organ | Lens | Structure | `pin-${Structure}`;
export type Heart = { id: "anatomy-lab"; step: number; inspected?: Organ };
export type Leaf = {
  id: "plant-cell";
  high: boolean;
  focus: number;
  matched: Structure[];
  name?: Structure;
  pin?: Structure;
  inspecting?: Structure;
  mismatch?: boolean;
};
export type State = Heart | Leaf;
export function initialState(id: LabId): State {
  return id === "anatomy-lab"
    ? { id, step: 0 }
    : { id, high: false, focus: -2, matched: [] };
}
export const demoSteps: Record<LabId, Action[]> = {
  "anatomy-lab": route.slice(1),
  "plant-cell": [
    "high",
    "plus",
    "plus",
    ...parts.flatMap((part): Action[] => [part, `pin-${part}`]),
  ],
};
export function isComplete(s: State) {
  return s.id === "anatomy-lab"
    ? s.step === route.length - 1
    : s.matched.length === parts.length;
}
export const focused = (s: Leaf) => s.high && s.focus === 0;
export function reduce(s: State, a: Action): State {
  if (s.id === "anatomy-lab") {
    if (!Object.hasOwn(organs, a) || isComplete(s)) return s;
    if (a === route[s.step + 1]) return { id: s.id, step: s.step + 1 };
    return { ...s, inspected: a as Organ };
  }
  if (a === "low" || a === "high")
    return {
      ...s,
      high: a === "high",
      pin: undefined,
      name: undefined,
      inspecting: undefined,
      mismatch: false,
    };
  if (a === "plus" || a === "minus")
    return !s.high
      ? s
      : {
          ...s,
          focus: Math.max(-2, Math.min(2, s.focus + (a === "plus" ? 1 : -1))),
          pin: undefined,
          name: undefined,
          inspecting: undefined,
          mismatch: false,
        };
  if (!focused(s)) return s;
  const isPin = a.startsWith("pin-");
  const part = (isPin ? a.slice(4) : a) as Structure;
  if (!Object.hasOwn(structures, part)) return s;
  if (s.matched.includes(part))
    return {
      ...s,
      inspecting: part,
      pin: undefined,
      name: undefined,
      mismatch: false,
    };
  const pin = isPin ? part : s.pin;
  const name = isPin ? s.name : part;
  if (pin && name) {
    if (pin === name)
      return {
        ...s,
        pin: undefined,
        name: undefined,
        mismatch: false,
        inspecting: undefined,
        matched: [...s.matched, name],
      };
    return {
      ...s,
      name,
      pin: undefined,
      inspecting: undefined,
      mismatch: true,
    };
  }
  return { ...s, pin, name, inspecting: undefined, mismatch: false };
}

export function message(s: State, check = false) {
  if (s.id === "anatomy-lab") {
    const here = route[s.step];
    if (isComplete(s))
      return "Full circuit traced. The lungs supplied oxygen and the heart pumped blood back to the body.";
    if (check) return organs[here].hint;
    if (s.inspected && s.inspected !== here)
      return `${organs[s.inspected].detail} The drop is still at the ${organs[here].name.toLowerCase()}.`;
    return s.step === 0
      ? "Trace the blood drop from the body. Tap the first chamber it reaches along the blue vessel."
      : organs[here].detail + " Where does it go next?";
  }
  if (!s.high)
    return check
      ? "Select 400× to magnify the central leaf cell."
      : "A leaf is made of many cells. Choose 400× to look inside one.";
  if (s.focus !== 0)
    return check
      ? `Tap ${s.focus < 0 ? "+" : "−"} to bring the focus mark to the center.`
      : "Use the focus controls until the cell comes into sharp view.";
  const last = s.inspecting ?? s.matched.at(-1);
  if (isComplete(s) && last)
    return "All four structures identified. " + structures[last].detail;
  const target = s.name ?? s.pin ?? parts.find((p) => !s.matched.includes(p))!;
  const info = structures[target];
  if (check)
    return `Look for ${info.appearance}. Pair the ${info.name.toLowerCase()} with pin ${info.pin}.`;
  if (s.name)
    return (
      (s.mismatch ? "Try another pin. " : "") +
      `${info.name} · Look for ${info.appearance}.`
    );
  if (s.pin)
    return `Pin ${info.pin} points to ${info.appearance}. Choose its name.`;
  return last
    ? structures[last].detail + " Match another pin."
    : "Match each pin to a name. Tap either one first.";
}
