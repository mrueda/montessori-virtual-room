import { expect, test } from "vitest";
import {
  examples,
  initialState,
  reduce,
  isComplete,
  reading,
  apples,
  message,
  tools,
  demoSteps,
  restart,
  type Action,
} from "./model";
for (const id of Object.keys(examples) as (keyof typeof examples)[])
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
test("the bowl must be zeroed before apples enter it", () => {
  const bowl = initialState("market");
  expect(reading(bowl).net).toBe(120);
  expect(message(bowl)).toContain("empty bowl weighs 120 g");
  for (const i of apples.keys()) expect(reduce(bowl, `apple-${i}`)).toBe(bowl);
  const zero = reduce(bowl, "tare");
  expect(reading(zero).net).toBe(0);
  const weighed = reduce(zero, "apple-0");
  expect(reading(weighed).net).toBe(180);
  expect(reduce(weighed, "tare")).toBe(weighed);
  expect(reduce(weighed, "apple-0")).toEqual(zero);
});
test.each([500, 600])(
  "all apple subsets give exact readings for the %i g order",
  (order) => {
    const start = { ...initialState("market"), order };
    const zero = reduce(start, "tare");
    const matches: number[][] = [];
    for (let mask = 0; mask < 2 ** apples.length; mask++) {
      const weights = apples.filter((_, i) => mask & (1 << i));
      const sum = weights.reduce((a, b) => a + b, 0);
      let s = zero;
      for (const i of apples.keys())
        if (mask & (1 << i)) s = reduce(s, `apple-${i}`);
      expect(reading(s).net).toBe(sum);
      expect(reading(s).gross).toBe(sum + 120);
      if (weights.length > 1)
        expect(message(s)).toContain(weights.join(" + ") + " = " + sum + " g");
      if (sum === order) matches.push(weights);
      else if (sum)
        expect(message(s)).toContain(
          Math.abs(order - sum) + " g " + (sum < order ? "short" : "over"),
        );
      expect(tools(s).some(([a]) => a === "price")).toBe(sum === order);
      expect(reduce(s, "price").sale).toBe(sum === order);
    }
    expect(matches).toEqual(
      order === 500 ? [[180, 125, 195]] : [[180, 195, 225]],
    );
    const partial = reduce(zero, "apple-2");
    const demo = demoSteps(partial).reduce(reduce, restart(partial));
    expect(isComplete(demo)).toBe(true);
    expect(reading(demo).net).toBe(order);
    expect(reduce(partial, "reset")).toEqual(start);
  },
);
test("correct change and fill a second order", () => {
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
