import { expect, test } from "vitest";
import {
  allocate,
  harvested,
  harvestMonth,
  placement,
  readyToSow,
  startPlot,
  tend,
} from "../garden/model";
import {
  days,
  frequency,
  generations,
  genotypes,
  inheritance,
  isDone,
  plan,
  record,
  type Log,
} from "../rabbits/model";
import { crops, growingSteps } from "../../content/en/garden";

for (const crop of ["lettuce", "radish"] as const) {
  test(
    crop + " needs each planting spot exactly once and a final harvest",
    () => {
      let plot = startPlot(crop);
      expect(tend(plot, 2)).toBe(plot);
      for (const step of growingSteps[crop]) {
        expect(harvested(plot)).toBe(false);
        if (placement(plot)) {
          expect(step).toBe(
            crop === "lettuce" ? "Set three plugs" : "Sow three seeds",
          );
          expect(tend(plot)).toBe(plot);
          expect(tend(plot, -1)).toBe(plot);
          plot = tend(plot, 2);
          expect(tend(plot, 2)).toBe(plot);
          plot = tend(tend(plot, 0), 1);
        } else plot = tend(plot);
      }
      expect(plot.spots).toEqual([2, 0, 1]);
      expect(harvested(plot)).toBe(true);
      expect(tend(plot)).toBe(plot);
      expect(startPlot(crop).spots).toEqual([]);
    },
  );

  test(crop + " calendar and school budget use the whole row", () => {
    expect(readyToSow(crop, 1)).toBe(false);
    expect(readyToSow(crop, 4)).toBe(true);
    expect(harvestMonth(crop, 4)).toBe(5);
    const data = crops[crop];
    for (let i = -1; i <= data.yield + 1; i++) {
      const { keep, sell, revenue, net } = allocate(crop, i);
      expect(keep + sell).toBe(data.yield);
      expect(keep).toBeGreaterThanOrEqual(0);
      expect(sell).toBeGreaterThanOrEqual(0);
      expect(revenue).toBe(sell * data.price);
      expect(net).toBe(revenue - data.cost);
    }
  });
}

test("the rota separates daily care, Friday's deeper clean and the weekend", () => {
  let log: Log = {};
  expect(record(log, 7, "watch")).toBe(log);
  for (const [day] of days.entries()) {
    expect(record(log, day, "clean")).toBe(log);
    log = record(log, day, "watch");
    expect(record(log, day, "deep")).toBe(log);
    expect(record(log, day, "wash")).toBe(log);
    for (const task of ["water", "clean", "hay"] as const)
      log = record(log, day, task);
    expect(record(log, day, "hay")).toBe(log);
    if (day === 4) {
      expect(record(log, day, "wash")).toBe(log);
      log = record(log, day, "deep");
    } else expect(record(log, day, "deep")).toBe(log);
    expect(isDone(log, day)).toBe(false);
    log = record(log, day, "wash");
    expect(isDone(log, day)).toBe(true);
    expect(log[day]).toHaveLength(plan(day).length);
  }
  expect(Object.keys(log)).toHaveLength(7);
});

test("inherited allele pairs have the same probabilities whichever parent is first", () => {
  for (const a of genotypes)
    for (const b of genotypes)
      expect(inheritance(a, b).sort()).toEqual(inheritance(b, a).sort());
  expect(inheritance("Bb", "Bb")).toEqual(["BB", "Bb", "Bb", "bb"]);
  expect(inheritance("bb", "BB")).toEqual(Array(4).fill("Bb"));
});

test("population frequency counts two gene copies per animal", () => {
  expect(generations.map((g) => frequency(g).total)).toEqual([
    40, 40, 40, 40, 40,
  ]);
  expect(generations.map((g) => frequency(g).percent)).toEqual([
    30, 40, 37.5, 47.5, 55,
  ]);
});
