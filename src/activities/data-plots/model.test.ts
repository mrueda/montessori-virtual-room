import { expect, test } from "vitest";
import { plotCue } from "../../../walkthrough/bench/plots";
import { targets } from "./chart";
import {
  charts,
  example,
  initialState,
  isComplete,
  message,
  records,
  reduce,
  type Action,
} from "./model";

const apply = (...actions: Action[]) => actions.reduce(reduce, initialState());

test("the demonstration points to each available control and ends with all three views compared", () => {
  let state = initialState();
  for (const [step, action] of example.entries()) {
    expect(isComplete(state)).toBe(false);
    const spot = targets(state).find((target) => target.action === action)!;
    expect(spot.disabled).toBeFalsy();
    const [x, y, h] = plotCue(step);
    expect(x).toBe(spot.x);
    expect(Math.abs(y - spot.y)).toBeLessThan(spot.h / 2);
    expect(h).toBe(18);
    state = reduce(state, action);
  }
  expect(isComplete(state)).toBe(true);
  expect(message(state)).toContain("Comparison complete");
});

test("changing Thursday updates one water reading, preserving temperatures and all other days", () => {
  const original = records(initialState());
  const adjusted = apply("edit", "more", "more", "more");
  expect(records(adjusted)).toEqual(
    original.map((r) => (r.day === "Thursday" ? { ...r, water: 24 } : r)),
  );
  for (const chart of charts) {
    const days = targets(reduce(adjusted, chart)).filter((t) =>
      original.some((r) => r.day === t.action),
    );
    const horizontal = days.sort((a, b) => a.x - b.x).map((t) => t.action);
    expect(horizontal).toEqual(
      chart === "Scatter"
        ? ["Monday", "Wednesday", "Friday", "Tuesday", "Saturday", "Thursday"]
        : original.map((r) => r.day),
    );
    expect(days.find((t) => t.action === "Thursday")?.description).toContain(
      "28 degrees Celsius, 24 litres",
    );
  }
});

test("only views of the corrected observation count and editing it restarts the comparison", () => {
  const trial = apply(
    "Thursday",
    "Line",
    "Scatter",
    "more",
    "more",
    "more",
    "Monday",
    "Line",
    "Bars",
  );
  expect(trial.compared).toEqual(["Scatter"]);
  const bars = reduce(trial, "Thursday");
  expect(message(bars, true)).toContain("open Line");
  expect(isComplete(reduce(bars, "Bars"))).toBe(false);
  const done = reduce(bars, "Line");
  expect(isComplete(done)).toBe(true);
  const changed = reduce(done, "more");
  expect(isComplete(changed)).toBe(false);
  expect(changed.compared).toEqual([]);
  expect(message(changed, true)).toContain("4 L less");
  expect(reduce(changed, "more")).toBe(changed);
  expect(apply("edit", "less", "less", "less").thursday).toBe(4);
  expect(apply("more", "Saturday", "less").thursday).toBe(12);
});
