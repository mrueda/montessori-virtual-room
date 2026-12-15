export const samples = [
  { name: "Orchard", layers: [30, 15, 5] },
  { name: "Kitchen garden", layers: [15, 20, 15] },
] as const;
export const observations = [
  { time: "1 minute", particle: "Sand", color: "#dfb46e" },
  { time: "2 hours", particle: "Silt", color: "#af7850" },
  { time: "48 hours", particle: "Clay", color: "#8c4936" },
] as const;
export const boundary = (sample: number, index: number) =>
  samples[sample].layers
    .slice(0, index + 1)
    .reduce<number>((sum, x) => sum + x, 0);
export const proportion = (sample: number, index: number) =>
  Math.round((100 * samples[sample].layers[index]) / boundary(sample, 2));
