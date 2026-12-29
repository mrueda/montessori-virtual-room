import { crops, growingSteps, type Crop } from "../../content/en/garden";

export type Plot = { crop: Crop; stage: number; spots: number[] };
export function startPlot(crop: Crop): Plot {
  return { crop, stage: 0, spots: [] };
}
export const placement = ({ crop, stage }: Plot) =>
  stage === (crop === "radish" ? 1 : 4);
export const harvested = (p: Plot) => p.stage === growingSteps[p.crop].length;
export function tend(plot: Plot, index?: number): Plot {
  if (harvested(plot)) return plot;
  if (placement(plot)) {
    if (
      index === undefined ||
      ![0, 1, 2].includes(index) ||
      plot.spots.includes(index)
    )
      return plot;
    const spots = [...plot.spots, index];
    return { ...plot, spots, stage: plot.stage + Number(spots.length === 3) };
  }
  if (index !== undefined) return plot;
  return { ...plot, stage: plot.stage + 1 };
}
export function readyToSow(crop: Crop, month: number) {
  return crops[crop].months.some((m) => month === m);
}
// Mid-month sowings let learners compare the harvest window across crops.
export function harvestMonth(crop: Crop, month: number) {
  return (
    new Date(
      Date.UTC(2026, month - 1, 15 + 7 * crops[crop].weeks),
    ).getUTCMonth() + 1
  );
}
export function allocate(crop: Crop, kitchen: number) {
  const product = crops[crop];
  const keep = Math.min(product.yield, Math.max(0, Math.round(kitchen)));
  const sell = product.yield - keep;
  const revenue = sell * product.price;
  return { keep, sell, revenue, net: revenue - product.cost };
}
