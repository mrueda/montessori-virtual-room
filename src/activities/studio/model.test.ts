import { expect, test } from "vitest";
import { studioCue } from "../../../walkthrough/bench/studio";
import { targets, demoSpot } from "./board";
import {
  examples,
  expression,
  initialState,
  isComplete,
  message,
  reduce,
  values,
  type Action,
  type Sheet,
} from "./model";

for (const id of ["field-notes", "spreadsheet"] as const) {
  test(
    id + " demonstrates only visible controls and aligns every guide cue",
    () => {
      let s = initialState(id);
      for (const [step, action] of examples[id].entries()) {
        expect(isComplete(s)).toBe(false);
        const spot = demoSpot(id, step);
        expect(spot.action).toBe(action);
        expect(targets(s)).toContainEqual(spot);
        expect(studioCue(id, step)).toEqual([spot.x, spot.y, 18]);
        s = reduce(s, action);
      }
      expect(isComplete(s)).toBe(true);
      expect(isComplete(initialState(id))).toBe(false);
    },
  );
}
test("the notebook checks individual observations, even when both columns total 100%", () => {
  const start = initialState("field-notes");
  expect(reduce(start, "bed-0")).toEqual(start);
  const wrong: Action[] = [
    "choose-30",
    "choose-60",
    "choose-10",
    "choose-30",
    "choose-40",
    "choose-30",
  ];
  const s = wrong.reduce(reduce, start);
  expect(message(s)).toContain("Revisit Orchard sand");
  expect(message(s, true)).toContain("30 ÷ 50 × 100 = 60%");
  expect(isComplete(reduce(s, "bed-0"))).toBe(false);
  const corrected = (
    ["field-1", "choose-30", "field-0", "choose-60"] as Action[]
  ).reduce(reduce, s);
  expect(message(corrected)).toContain("larger share of sand");
  const retry = reduce(corrected, "bed-1");
  expect(isComplete(retry)).toBe(false);
  expect(isComplete(reduce(retry, "bed-0"))).toBe(true);
  expect(s).toEqual(wrong.reduce(reduce, start));
});
test("formula entry retains references and uses the matching row on fill down", () => {
  const enter = (...actions: Action[]) =>
    actions.reduce(reduce, initialState("spreadsheet")) as Sheet;
  const trial = enter("B", "-", "C");
  expect(expression(trial)).toBe("=B2-C2");
  expect(values(trial, 0).E).toBe(3.5);
  expect(message(trial, true)).toContain("multiply B2 by C2");
  expect(reduce(trial, "fill")).toBe(trial);
  const s = enter("C", "*", "B", "E", "-", "D");
  expect(values(s, 0)).toMatchObject({ E: 36, F: 24 });
  expect(expression(s)).toBe("=E2-D2");
  expect(values(s, 1).F).toBeUndefined();
  const sheet = reduce(s, "fill") as Sheet;
  expect(values(sheet, 1)).toMatchObject({ E: 28, F: 19 });
  expect(expression(sheet)).toBe("=E3-D3");
  const done = reduce(reduce(sheet, "more"), "more") as Sheet;
  expect(values(done, 1)).toMatchObject({ E: 36, F: 27 });
  expect(isComplete(done)).toBe(true);
  expect(isComplete(reduce(done, "less"))).toBe(false);
  expect(isComplete(reduce(done, "more"))).toBe(false);
  expect(expression(reduce(s, "clear") as Sheet)).toBe("=");
});
