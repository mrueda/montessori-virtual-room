import { expect, test } from "vitest";
import { cellCue } from "../../../walkthrough/bench/cellModel";
import {
  type Action,
  initialState,
  reduce,
  isComplete,
  layers,
  parts,
  checkWork,
  message,
  demoSteps,
  point,
  targets,
  view,
} from "./model";
import { centres, helix } from "./shapes";

const explore = (...steps: Action[]) => steps.reduce(reduce, initialState());

test("the demonstration visits every structure and points to an exposed feature", () => {
  let state = initialState();
  for (const [step, action] of demoSteps.entries()) {
    const target = action === "zoom" ? state.selected! : action;
    expect(layers[state.layer].parts).toContain(target);
    const { x, z, y } = point(state, target);
    expect(cellCue(step)).toEqual([330 + x, 288 + z, y + 7]);
    expect(isComplete(state)).toBe(false);
    state = reduce(state, action);
  }
  expect(isComplete(state)).toBe(true);
  expect(state.seen).toHaveLength(Object.keys(parts).length);
  expect(message(state)).toContain("Exploration complete");
  expect(reduce(state, "reset")).toEqual(initialState());
});

test("repetition and visits out of order preserve discoveries across layers", () => {
  const state = explore(
    "strands",
    "wall",
    "wall",
    "zoom",
    "turn",
    "nucleolus",
    "zoom",
  );
  expect(state.seen).toEqual(["wall", "nucleolus"]);
  expect(state.layer).toBe("dna");
  expect(state.turn).toBe(0);
  expect(checkWork(state)).toContain("DNA strands");
  const nucleus = reduce(reduce(state, "pairs"), "back");
  expect(checkWork(nucleus)).toContain("nuclear envelope");
  expect(checkWork(reduce(nucleus, "back"))).toContain("cell membrane");
  expect(isComplete(nucleus)).toBe(false);
  const reverse = explore(
    "zoom",
    "zoom",
    ...layers.dna.parts,
    "back",
    ...layers.nucleus.parts,
    "back",
    ...layers.cell.parts,
  );
  expect(isComplete(reverse)).toBe(true);
});

test("rotating preserves each inspection and keeps all physical targets on the model", () => {
  let state = initialState();
  expect(targets(state, "chloroplast")).toHaveLength(
    centres.chloroplast.length,
  );
  expect(targets(state, "mitochondrion")).toHaveLength(
    centres.mitochondrion.length,
  );
  for (const section of Object.values(layers)) {
    const start = reduce(state, section.parts[0]);
    state = start;
    for (let turn = 0; turn < 12; turn++) {
      for (const part of section.parts) {
        for (const { x, z, y } of targets(state, part)) {
          expect(Math.abs(x)).toBeLessThan(310);
          expect(Math.abs(z)).toBeLessThan(240);
          expect(y).toBeGreaterThan(0);
        }
      }
      state = reduce(state, "turn");
    }
    expect(state).toEqual(start);
    state = reduce(state, "zoom");
  }
});

test("the two strands stay opposite each other and the marker follows the exposed strand", () => {
  let state = explore("zoom", "zoom");
  for (let turn = 0; turn < 12; turn++) {
    const { angle } = view(state);
    const a = helix(4 / 22, angle, 0),
      b = helix(4 / 22, angle, 1);
    const near = a[2] >= b[2] ? a : b;
    expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeCloseTo(
      130,
      1,
    );
    expect(point(state, "strands")).toMatchObject({ x: near[0], z: near[1] });
    state = reduce(state, "turn");
  }
});
