// Plan views shared by the paper diagram and the sculpted worktable model.
// Dimensions describe the enlarged teaching aid, in millimetres.
export type Point = [number, number];
export const tau = Math.PI * 2;
export const centres = {
  chloroplast: [
    [128, -132, -0.23],
    [-22, -137, 0.26],
    [-158, 142, 0.19],
    [210, 67, -1.15],
  ],
  mitochondrion: [
    [-19, 132, 0.15],
    [-166, -133, -0.34],
    [207, -53, 1.3],
  ],
} as const;
export function cellEdge(inset: number): Point[] {
  const x = 285 - inset,
    z = 215 - inset;
  const r = 76 - inset;
  return Array.from({ length: 52 }, (_, i) => {
    const quadrant = Math.floor(i / 13);
    const a = ((quadrant + (i % 13) / 12) * Math.PI) / 2;
    return [
      (quadrant === 0 || quadrant === 3 ? 1 : -1) * (x - r) + r * Math.cos(a),
      (quadrant < 2 ? 1 : -1) * (z - r) + r * Math.sin(a),
    ];
  });
}
export const vacuole: Point[] = [
  [-37, -60],
  [-18, -83],
  [38, -85],
  [85, -83],
  [137, -87],
  [162, -73],
  [164, -41],
  [178, 6],
  [162, 61],
  [132, 80],
  [88, 74],
  [54, 86],
  [15, 91],
  [-35, 73],
  [-45, 42],
  [-41, 14],
];
export const vesicles: Point[] = [
  [59, 127],
  [174, 87],
  [193, 119],
  [153, 164],
  [64, 104],
];
export function golgiCurve(i: number): Point[] {
  return Array.from({ length: 13 }, (_, j) => {
    const u = j / 6 - 1;
    return [
      123 + (48 - 3 * Math.abs(2 - i)) * u,
      119 + i * 10 - u * u * 18 + Math.sin(u * 4 + i) * 1.5,
    ];
  });
}
export function roughCurve(i: number): Point[] {
  return Array.from({ length: 23 }, (_, j) => {
    const a = 1.87 + (j * 2.88) / 22 + i * 0.06;
    const r = 78 + i * 10 + Math.sin(j * 1.07 + i) * 2.5;
    return [-128 + r * Math.cos(a), 9 + r * Math.sin(a) * 0.92];
  });
}
export function cristae(): Point[] {
  return Array.from({ length: 39 }, (_, i) => {
    const x = (i / 38 - 0.5) * 61;
    return [x, 12 * Math.sin(i * 0.7) * Math.sqrt(1 - (x / 35) ** 2)];
  });
}
export function thread(i: number): Point[] {
  return Array.from({ length: 90 }, (_, j) => {
    const a = (i * 0.47 + (j / 89) * 0.41) * Math.PI + 0.12;
    const r = 0.59 + Math.sin(a * 17 + i) * 0.113 + Math.sin(a * 6) * 0.047;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
}
// One greatly enlarged DNA fragment. Opposite points on a right-handed
// double helix are joined by pairs of bases.
export function helix(
  t: number,
  turn: number,
  strand: number,
): [number, number, number] {
  const phase = turn + Math.PI * (4.38 * t + strand);
  const x = (t - 0.5) * 490,
    z = 65 * Math.sin(phase);
  return [
    x * 0.927 - z * 0.375,
    x * 0.375 + z * 0.927,
    90 + 65 * Math.cos(phase),
  ];
}
export const bases = ["#d57f4f", "#e8b944", "#6aab88", "#d05a7a"];
