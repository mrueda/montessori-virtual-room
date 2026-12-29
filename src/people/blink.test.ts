import { actors, costumes } from "../../walkthrough/people/cast";
import { expect, test } from "vitest";
import { createBlink } from "../../walkthrough/people/blink";

function sample(phase: number, fps: number) {
  const blink = createBlink(phase);
  return Array.from({ length: 30 * fps }, (_, i) => blink(i / fps));
}

test.each([3, 4, 5, 7, 10, 30, 60])(
  "each blink closes, partly reopens and settles at %i fps",
  (fps) => {
    const frames = sample(1.8, fps);
    expect(Math.min(...frames)).toBe(0);
    expect(Math.max(...frames)).toBe(1);
    let blinks = 0;
    for (let i = 0; i < frames.length; i++) {
      if (frames[i] !== 1 || frames[i + 1] === 1) continue;
      blinks++;
      expect(frames[i + 1]).toBeGreaterThan(0);
      expect(frames[i + 1]).toBeLessThan(1);
      expect(frames[i + Math.ceil(0.23 * fps) + 1]).toBe(0);
    }
    expect(blinks).toBeGreaterThanOrEqual(7);
    expect(blinks).toBeLessThanOrEqual(11);
  },
);

test("the cadence varies independently per guide and repeats on replay", () => {
  const frames = sample(0, 30);
  expect(frames).toEqual(sample(0, 30));
  expect(frames).not.toEqual(sample(11.2, 30));
  const peaks = frames.flatMap((v, i) =>
    v === 1 && frames[i - 1] !== 1 ? [i / 30] : [],
  );
  const intervals = peaks.slice(1).map((t, i) => t - peaks[i]);
  expect(Math.max(...intervals) - Math.min(...intervals)).toBeGreaterThan(1);
});

test("pausing on a frame is stable, but a seek or long gap clears closure", () => {
  const blink = createBlink(0);
  for (const start of [0, 100, 0]) {
    expect(blink(start)).toBe(0);
    let count = 0;
    do {
      count++;
      expect(count).toBeLessThan(12);
    } while (blink(start + count / 3) !== 1);
    expect(blink(start + count / 3)).toBe(1);
  }
});

test("neighbouring teachers blink separately, including on slow devices", () => {
  const olivia = sample(costumes[actors.Olivia].phase, 30);
  const luca = sample(costumes[actors.Luca].phase, 30);
  expect(Math.abs(olivia.indexOf(1) - luca.indexOf(1))).toBeGreaterThan(10);
  // A single missed frame should still leave a visible closure on a phone.
  for (const frames of [olivia, luca]) {
    const first = frames.indexOf(1);
    expect(frames.slice(first, first + 3)).toEqual([1, 1, 1]);
  }
  expect(sample(costumes[actors.Olivia].phase, 1.5)).toContain(1);
});
