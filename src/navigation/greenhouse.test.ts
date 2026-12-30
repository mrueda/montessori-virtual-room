import { expect, test } from "vitest";
import { fresh, climate, tend } from "../../walkthrough/school/greenhouseState";

test("ventilation changes the climate without advancing time", () => {
  const start = tend(fresh(), 0, "Sow", "morning");
  const hot = tend(start, 0, "Next day", "morning");
  expect(hot.plants[0].growth).toBe(1);
  const cool = tend(start, 0, "Vents", "morning");
  expect(cool.day).toBe(1);
  expect(climate(cool, "morning").temp).toBeLessThan(
    climate(start, "morning").temp,
  );
  expect(climate(cool, "rain").humidity).toBeGreaterThan(
    climate(cool, "morning").humidity,
  );
  expect(tend(cool, 0, "Next day", "morning").plants[0].growth).toBe(2);
});
test("water and repot individual crops before harvesting", () => {
  let h = tend(fresh(), 0, "Sow", "evening");
  for (let i = 0; i < 4; i++) {
    if (h.plants[0].water < 30) h = tend(h, 0, "Water", "evening");
    h = tend(h, 0, "Next day", "evening");
  }
  expect(h.plants[0].growth).toBe(4);
  expect(tend(h, 0, "Harvest", "evening")).toBe(h);
  h = tend(h, 0, "Repot", "evening");
  for (let i = 0; i < 4; i++) {
    if (h.plants[0].water < 30) h = tend(h, 0, "Water", "evening");
    h = tend(h, 0, "Next day", "evening");
  }
  expect(h.plants[0].growth).toBe(8);
  h = tend(h, 0, "Harvest", "evening");
  expect(h.plants[0].harvest).toBe(1);
  expect(h.plants[1]).toEqual(fresh().plants[1]);
  expect(h.journal[0]).toContain("Picked");
});
