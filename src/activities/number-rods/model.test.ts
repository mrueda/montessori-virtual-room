import { describe, expect, it } from "vitest";
import { initialState, isComplete, reduce, quantityObservation } from "./model";
describe("Number Rods quantity exploration", () => {
  it("preserves an imperfect count for observation and correction", () => {
    let state = reduce(initialState(), { type: "count-rod", size: 3 });
    for (const index of [0, 0, 2])
      state = reduce(state, { type: "touch-section", index });
    expect(state.touches).toEqual([0, 0, 2]);
    expect(quantityObservation(state)).toContain("repeats or skips");
    state = reduce(state, { type: "repeat-count" });
    for (const index of [0, 1, 2])
      state = reduce(state, { type: "touch-section", index });
    expect(quantityObservation(state)).toContain("one touch in sequence");
    expect(isComplete(state)).toBe(false);
  });
  it("keeps quantity work while arranging the stair, and lets it repeat independently", () => {
    let state = reduce(initialState(), { type: "count-rod", size: 2 });
    state = reduce(state, { type: "touch-section", index: 0 });
    state = reduce(state, { type: "select", size: 10 });
    state = reduce(state, { type: "place" });
    expect(state.touches).toEqual([0]);
    expect(state.placed).toEqual([10]);
    state = reduce(state, { type: "undo-touch" });
    expect(state.touches).toEqual([]);
    state = reduce(state, { type: "count-rod", size: 3 });
    expect(state.placed).toEqual([10]);
  });
  it("bounds touch logs and rejects sections outside the selected rod", () => {
    let state = initialState();
    expect(reduce(state, { type: "touch-section", index: 1 })).toBe(state);
    for (let i = 0; i < 100; i++)
      state = reduce(state, { type: "touch-section", index: 0 });
    expect(state.touches).toHaveLength(40);
  });
});
