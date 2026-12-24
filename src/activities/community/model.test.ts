import { expect, test } from "vitest";
import {
  examples,
  initialState,
  reduce,
  isComplete,
  reading,
  type Action,
} from "./model";
import { projectIds } from "../../content/en/community";
for (const id of projectIds)
  test(id + " example completes the actual exercise", () => {
    const s = examples[id].reduce(reduce, initialState(id));
    expect(isComplete(s)).toBe(true);
    expect(reduce(s, "reset")).toEqual(initialState(id));
  });
test("overflow, excess irrigation and a fresh attempt", () => {
  const s = reduce(initialState("rainwater"), "rain");
  expect(reading(s).lost).toEqual(20);
  const over = (
    ["retry", "connect", "rain", "bed-0", "bed-0", "bed-0", "bed-0"] as Action[]
  ).reduce(reduce, s);
  expect(reading(over).left).toEqual(40);
  expect(isComplete(over)).toBe(false);
  expect(reading(reduce(over, "retry")).left).toEqual(80);
});
test("subtract the bowl only when empty, correct change and fill a second order", () => {
  const s = reduce(initialState("market"), "apple-0");
  expect(reading(reduce(s, "tare")).net).toBe(300);
  const sale = examples.market
    .slice(0, 6)
    .reduce(reduce, initialState("market"));
  expect(reading(sale).balance).toBe(75);
  const over = reduce(sale, "coin-100");
  expect(isComplete(over)).toBe(false);
  expect(reduce(over, "undo")).toEqual(sale);
  const second = (
    [
      ...examples.market,
      "another",
      "tare",
      "apple-0",
      "apple-4",
      "apple-5",
      "price",
      "coin-200",
      "coin-20",
      "coin-10",
    ] as Action[]
  ).reduce(reduce, initialState("market"));
  expect(second.order).toBe(600);
  expect(isComplete(second)).toBe(true);
});
import { shoot } from "./botany";
test("light reversal preserves earlier growth and changes the new tip", () => {
  const trial = {
    id: "light" as const,
    direction: -1 as const,
    days: [1, 1, -1, -1] as (1 | -1)[],
  };
  const growth = shoot(trial, false);
  expect(growth[3][0]).toBeGreaterThan(0);
  expect(growth[5][0]).toBeLessThan(growth[3][0]);
  expect(shoot(trial, true).every(([x]) => x === 0)).toBe(true);
});
test("sideways shoots grow upward regardless of which way the pot was turned", () => {
  for (const direction of [1, -1] as const) {
    const growth = shoot(
      {
        id: "gravity",
        direction,
        days: [direction, direction, direction, direction],
      },
      false,
    );
    expect(growth[1][1]).toBe(0);
    expect(growth[5][1]).toBeLessThan(-140);
    expect(Math.sign(growth[5][0])).toBe(direction);
  }
});
