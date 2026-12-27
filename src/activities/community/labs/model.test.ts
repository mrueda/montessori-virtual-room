import { expect, test } from "vitest";
import { labCue } from "../../../../walkthrough/bench/labs";
import { demoSpot, targets } from "./board";
import {
  demoSteps,
  initialState,
  reduce,
  isComplete,
  message,
  type Action,
} from "./model";

for (const id of ["anatomy-lab", "plant-cell"] as const) {
  test(
    id +
      " demo points to an active target at every step and finishes the exercise",
    () => {
      let s = initialState(id);
      for (const [step, action] of demoSteps[id].entries()) {
        expect(isComplete(s)).toBe(false);
        const spot = demoSpot(id, step);
        expect(spot.action).toBe(action);
        expect(targets(s)).toContainEqual(spot);
        expect(labCue(id, step)).toEqual([spot.x, spot.y, 16]);
        s = reduce(s, action);
      }
      expect(isComplete(s)).toBe(true);
      expect(isComplete(initialState(id))).toBe(false);
    },
  );
}

test("the circulation model keeps the drop in place when another organ is explored", () => {
  const start = initialState("anatomy-lab");
  const inspect = reduce(start, "la");
  expect(inspect).toMatchObject({ step: 0, inspected: "la" });
  expect(message(inspect)).toContain("still at the body");
  expect(message(inspect, true)).toContain("right atrium");
  const path: Action[] = ["ra", "rv", "lungs", "la", "lv"];
  const last = path.reduce(reduce, inspect);
  expect(isComplete(last)).toBe(false);
  expect(message(last, true)).toContain("back to the body");
  expect(isComplete(reduce(last, "body"))).toBe(true);
  expect(start).toEqual(initialState("anatomy-lab"));
});

test("a clear magnified view is needed to match a name and a pin in either order", () => {
  const start = initialState("plant-cell");
  expect(reduce(start, "chloroplast")).toBe(start);
  const blur = reduce(reduce(start, "high"), "minus");
  expect(blur).toMatchObject({ focus: -2 });
  expect(reduce(blur, "pin-wall")).toBe(blur);
  const clear = reduce(reduce(blur, "plus"), "plus");
  const mistake = reduce(reduce(clear, "pin-wall"), "chloroplast");
  expect(mistake).toMatchObject({
    matched: [],
    name: "chloroplast",
    mismatch: true,
  });
  expect(message(mistake, true)).toContain("pin D");
  const pair = reduce(mistake, "pin-chloroplast");
  expect(message(pair)).toContain("sugars");
  const again = reduce(reduce(pair, "low"), "high");
  const rest: Action[] = [
    "pin-nucleus",
    "nucleus",
    "pin-wall",
    "wall",
    "vacuole",
    "pin-vacuole",
  ];
  const complete = rest.reduce(reduce, again);
  expect(isComplete(complete)).toBe(true);
  expect(message(reduce(complete, "nucleus"))).toContain("DNA");
  expect(clear).toMatchObject({ matched: [] });
});
