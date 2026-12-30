import type { Weather } from "./atmosphere";

export const crops = ["Tomato", "Cucumber", "Strawberry"];
export const key = "montessori:greenhouse:v1";
export const fresh = () => ({
  day: 1,
  vents: false,
  plants: crops.map(() => ({ growth: 0, water: 35, large: false, harvest: 0 })),
  journal: [] as string[],
});
export type House = ReturnType<typeof fresh>;
export type Action =
  "Sow" | "Water" | "Repot" | "Harvest" | "Next day" | "Vents";
export function loadHouse(): House {
  try {
    const h: House = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      h &&
      Number.isSafeInteger(h.day) &&
      h.day > 0 &&
      typeof h.vents === "boolean" &&
      Array.isArray(h.journal) &&
      h.journal.every((v) => typeof v === "string") &&
      h.plants.length === 3 &&
      h.plants.every(
        (p) =>
          Number.isInteger(p.growth) &&
          p.growth >= 0 &&
          p.growth <= 8 &&
          Number.isInteger(p.water) &&
          p.water >= 0 &&
          p.water <= 100 &&
          typeof p.large === "boolean" &&
          Number.isSafeInteger(p.harvest) &&
          p.harvest >= 0,
      )
    )
      return h;
  } catch {
    /* Storage may be disabled. */
  }
  return fresh();
}
export function climate(h: House, w: Weather) {
  const heat = w === "morning" ? 32 : w === "evening" ? 25 : 21;
  const humidity =
    (w === "rain" ? 80 : 53) +
    Math.round(h.plants.reduce((s, p) => s + p.water, 0) / 20);
  return {
    temp: heat - (h.vents ? 6 : 0),
    humidity: Math.min(99, humidity - (h.vents ? 14 : 0)),
  };
}
export function advice(p: House["plants"][number]) {
  if (!p.growth) return "Sow";
  if (p.growth === 8) return "Harvest";
  if (p.growth === 4 && !p.large) return "Repot";
  if (p.water < 30) return "Water";
  return "Next day";
}
export function tend(h: House, i: number, a: Action, w: Weather): House {
  const next = structuredClone(h),
    p = next.plants[i];
  let note = "";
  if (a === "Vents") {
    next.vents = !h.vents;
    note = next.vents ? "Opened the roof vents" : "Closed the roof vents";
  } else if (a === "Next day") {
    const { temp, humidity } = climate(h, w);
    next.day++;
    const changes: string[] = [];
    next.plants.forEach((v, j) => {
      if (!v.growth || v.growth === 8) return;
      const paused =
        temp > 30 ||
        humidity > 90 ||
        v.water < 30 ||
        v.water > 85 ||
        (!v.large && v.growth === 4);
      if (!paused) {
        v.growth++;
        changes.push(
          crops[j] +
            " " +
            [
              "",
              "",
              "sprouted",
              "grew leaves",
              "needs a larger pot",
              "grew taller",
              "flowered",
              "set fruit",
              "is ripe",
            ][v.growth],
        );
      }
      v.water = Math.max(
        0,
        v.water - (temp > 26 ? 26 : humidity > 75 ? 12 : 19),
      );
    });
    note = changes.join(" · ") || "No new growth";
  } else if (a === "Sow" && !p.growth) {
    p.growth = 1;
    note = "Sowed " + crops[i].toLowerCase() + " seeds";
  } else if (a === "Water" && p.growth && p.water < 85) {
    p.water = Math.min(100, p.water + 32);
    note = "Watered " + crops[i].toLowerCase();
  } else if (a === "Repot" && p.growth === 4 && !p.large) {
    p.large = true;
    note = "Repotted " + crops[i].toLowerCase();
  } else if (a === "Harvest" && p.growth === 8) {
    p.harvest++;
    p.growth = 5;
    note = "Picked ripe " + crops[i].toLowerCase();
  } else return h;
  next.journal = [`Day ${next.day} · ${note}`, ...h.journal].slice(0, 30);
  return next;
}
