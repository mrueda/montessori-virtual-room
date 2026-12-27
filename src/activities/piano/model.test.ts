import { expect, test } from "vitest";
import { pianoCue } from "../../../walkthrough/bench/piano";
import {
  keyFor,
  keys,
  tunes,
  expected,
  initialState,
  isComplete,
  press,
  message,
  type State,
} from "./model";
import { strike } from "./sound";

const phrase = tunes[0].notes;
test("the guide touches each key in the 1867 first-edition phrase", () => {
  let state = initialState();
  expect(phrase.map((note) => keyFor(note).shortcut).join("")).toBe(
    "HYHYHDGFS",
  );
  for (const [step, note] of phrase.entries()) {
    expect(isComplete(state)).toBe(false);
    expect(expected(state)).toBe(note);
    const key = keyFor(note);
    const [x, z, height] = pianoCue(step);
    expect(x).toBe(52 + key.center * 112);
    expect(z < 363).toBe(key.sharp);
    expect(height > 52).toBe(key.sharp);
    const other = press(state, "G4");
    expect(expected(other)).toBe(note);
    state = press(other, note);
  }
  expect(isComplete(state)).toBe(true);
  expect(isComplete(press(state, "G5"))).toBe(true);
  expect(isComplete(initialState())).toBe(false);
});

test("matching keeps the reference private unless the learner asks for help", () => {
  const start: State = { tune: tunes[0], mode: "match", target: "C5", step: 0 };
  expect(message(start)).not.toContain("C5");
  expect(message(press(start, "G4"))).toContain("higher");
  expect(message(press(start, "F5"))).toContain("lower");
  expect(message(start, true)).toContain("C5");
  expect(isComplete(press(start, "C5"))).toBe(true);
  expect(expected(start)).toBe("C5");
  const free: State = { tune: tunes[0], mode: "free", step: 0 };
  expect(isComplete(phrase.reduce(press, free))).toBe(false);
});

test("every keyboard shortcut has its own pitch and a finite, damped strike", () => {
  expect(new Set(keys.map((key) => key.shortcut)).size).toBe(13);
  expect(keyFor("A4").frequency).toBe(440);
  expect(keyFor("G5").frequency).toBeCloseTo(2 * keyFor("G4").frequency, 5);
  for (const key of keys) {
    const sample = strike(key.frequency, 24000);
    const peak = sample.reduce((p, x) => Math.max(p, Math.abs(x)), 0);
    expect(peak).toBeGreaterThan(0.1);
    expect(peak).toBeLessThan(0.8);
    expect(sample[0]).toBeCloseTo(0, 5);
    expect(sample.at(-1)).toBeCloseTo(0, 4);
  }
});

for (const tune of tunes)
  test(
    tune.title +
      " has a matching guide gesture for every note and retains repeated keys",
    () => {
      let state = initialState(tune);
      for (const [i, note] of tune.notes.entries()) {
        expect(expected(state)).toBe(note);
        expect(pianoCue(i, tune)[0]).toBe(52 + keyFor(note).center * 112);
        state = press(state, note);
        expect(state.step).toBe(i + 1);
      }
      expect(isComplete(state)).toBe(true);
      expect(message(state)).toContain(tune.title);
    },
  );
