import { organs, structures } from "../../../content/en/biology";
import type { LabId } from "../../../content/en/community";
import {
  demoSteps,
  focused,
  route,
  type Action,
  type State,
  type Structure,
} from "./model";

// Coordinates in the same 1000 × 560 plane for the 2D atlas, bench and demo hand.
export type Spot = {
  action: Action;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
};
const heart: Spot[] = [
  {
    action: "lungs",
    label: organs.lungs.name,
    x: 139,
    y: 190,
    width: 227,
    height: 295,
  },
  {
    action: "la",
    label: organs.la.name,
    x: 608,
    y: 215,
    width: 171,
    height: 138,
  },
  {
    action: "lv",
    label: organs.lv.name,
    x: 597,
    y: 373,
    width: 175,
    height: 148,
  },
  {
    action: "ra",
    label: organs.ra.name,
    x: 383,
    y: 224,
    width: 177,
    height: 134,
  },
  {
    action: "rv",
    label: organs.rv.name,
    x: 406,
    y: 365,
    width: 180,
    height: 133,
  },
  {
    action: "body",
    label: organs.body.name,
    x: 858,
    y: 292,
    width: 226,
    height: 490,
  },
];
const lenses: Spot[] = [
  { action: "low", label: "100×", x: 684, y: 77, width: 173, height: 97 },
  { action: "high", label: "400×", x: 879, y: 77, width: 173, height: 97 },
];
const focusControls: Spot[] = [
  {
    action: "minus",
    label: "Decrease focus",
    x: 657,
    y: 444,
    width: 117,
    height: 122,
  },
  {
    action: "plus",
    label: "Increase focus",
    x: 906,
    y: 444,
    width: 117,
    height: 122,
  },
];
const tags: Structure[] = ["vacuole", "wall", "chloroplast", "nucleus"];
const cardSpots: Spot[] = tags.map((action, i) => ({
  action,
  label: structures[action].name,
  x: 782,
  y: 177 + i * 99,
  width: 370,
  height: 92,
}));
function pin(part: Structure, x: number, y: number): Spot {
  return {
    action: `pin-${part}`,
    label: "Pin " + structures[part].pin,
    x,
    y,
    width: 129,
    height: 128,
  };
}
const pins = [
  pin("wall", 163, 132),
  pin("nucleus", 106, 340),
  pin("vacuole", 320, 262),
  pin("chloroplast", 435, 408),
];
export const leafSpots = [...pins, ...cardSpots];
const leaf = [...lenses, ...focusControls, ...leafSpots];
export function describe(s: State, action: Action) {
  if (s.id === "anatomy-lab") {
    if (route[s.step] === action) return "The blood drop is here.";
    return;
  }
  if (action === "low" || action === "high")
    return (s.high ? action === "high" : action === "low")
      ? "Current magnification"
      : "Change magnification";
  if (action === "plus" || action === "minus") {
    const distance = Math.abs(s.focus) === 1 ? "one step" : "two steps";
    return `Focus is ${distance} ${s.focus < 0 ? "below" : "above"} center.`;
  }
  const isPin = action.startsWith("pin-");
  const part = (isPin ? action.slice(4) : action) as Structure;
  const info = structures[part];
  if (s.matched.includes(part))
    return `Matched. Pin ${info.pin}, ${info.name}. Select to review.`;
  if (isPin) return `Points to ${info.appearance}.`;
  return s.name === part ? "Name selected. Choose a pin." : undefined;
}
export function targets(state: State) {
  if (state.id === "anatomy-lab") return heart;
  return focused(state)
    ? [...lenses, ...leafSpots]
    : state.high
      ? [...lenses, ...focusControls]
      : lenses;
}
export function demoSpot(id: LabId, step: number) {
  const steps = demoSteps[id];
  const action = steps[Math.max(0, Math.min(step, steps.length - 1))];
  return (id === "anatomy-lab" ? heart : leaf).find(
    (spot) => spot.action === action,
  )!;
}
