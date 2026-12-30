import { schoolFloor } from "../architecture";
import { connectingDoor } from "./connectingDoor";
import * as T from "three";
import type { Space, Finishes } from "../architecture";
import { paint } from "../textures";
import { loadPanorama } from "../interior/finishes";
import { housePlants } from "../interior/plant";

export const studios = [
  { name: "Art studio", x: -11.65, z: -3.1, color: "#416c60" },
  { name: "Textile studio", x: -11.65, z: 3.38, color: "#904e46" },
  { name: "Woodworking", x: -9.35, z: 0.18, color: "#956035" },
  { name: "Multipurpose room", x: -9.35, z: 4.83, color: "#435e79" },
];
export const stairZ = -3.1;
export const onArtsWing = (x: number, z: number) =>
  x < -2.19 && z > -7.08 && z < 7.08;
export const stairHeight = (x: number, z: number) =>
  onArtsWing(x, z)
    ? Math.abs(z - stairZ) < 0.96 && x > -9.35
      ? 4 * T.MathUtils.clamp((-x - 2.85) / 6.5, 0, 1)
      : 4
    : 0;
export function artsWing(space: Space, finishes: Finishes, redraw: () => void) {
  const { board, box, cyl, mesh, frame, block } = space;
  const { wood } = finishes;
  const oak = "#985d37",
    green = "#305647",
    cream = "#fff4dd";
  const plant = housePlants(space, finishes);
  function sign(
    text: string,
    x: number,
    y: number,
    z: number,
    angle: number,
    width: number,
    color = green,
  ) {
    const map = paint(768, 158, (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 768, 158);
      c.strokeStyle = "#f1d89d";
      c.lineWidth = 5;
      c.strokeRect(10, 10, 748, 138);
      c.font = "bold 78px Georgia";
      c.textAlign = "center";
      c.fillStyle = "#fff6da";
      c.fillText(text, 384, 104, 702);
    });
    const plaque = mesh(
      new T.PlaneGeometry(width, width * 0.206),
      new T.MeshBasicMaterial({ map }),
      x,
      y,
      z,
    );
    plaque.rotation.y = angle;
    plaque.castShadow = false;
  }
  // A continuous stair from the hallway with a level approach and landing.
  const run = 6.5,
    n = 24;
  board(-2.56, 0.013, stairZ, 0.63, 0.026, 1.9, oak);
  for (let j = 0; j < n; j++) {
    const h = (4 * (j + 1)) / n,
      x = -2.85 - (run * (j + 0.5)) / n;
    box(x, h / 2 - 0.022, stairZ, run / n, h - 0.044, 1.91, "#d4ad7e", wood);
    board(x, h - 0.022, stairZ, run / n + 0.026, 0.044, 1.91, oak);
    if (j % 2 === 0)
      for (const d of [-1, 1])
        box(x, h + 0.42, stairZ + d * 0.81, 0.05, 0.91, 0.05, green);
  }
  for (const d of [-1, 1]) {
    const z = stairZ + d * 0.95;
    box(-6.1, 2.01, z, 6.6, 4.02, 0.12, cream);
    box(-6.1, 4.48, z, 6.6, 0.96, 0.12, green);
    // Tie the sloped handrail into the landing trim.
    board(-9.35, 4.48, stairZ + d * 0.86, 0.17, 1.04, 0.34, green);
    board(-9.35, 5.015, stairZ + d * 0.86, 0.21, 0.09, 0.38, oak);
    board(-6.1, 4.995, z, 6.65, 0.08, 0.18, oak);
    board(
      -6.1,
      2.95,
      stairZ + d * 0.81,
      Math.hypot(run, 4),
      0.081,
      0.094,
      oak,
    ).rotation.z = -Math.atan2(4, run);
    box(-2.49, 1.32, z, 0.16, 2.64, 0.13, oak, wood);
  }
  sign("Creative Arts ↑", -2.49, 2.84, stairZ, Math.PI / 2, 1.92);
  box(-6.1, 6.42, -4.05, 6.6, 2.82, 0.12, cream);
  box(-6.1, 6.42, -2.055, 6.6, 2.82, 0.1, cream);
  // Floor planks stop at the two stair rails.
  schoolFloor(box, wood, -16.2, -9.35, -7.25, 7.25, 4);
  schoolFloor(box, wood, -9.35, -2.95, -7.25, -4.05, 4);
  schoolFloor(box, wood, -9.35, -2.95, -2.15, 7.25, 4);
  box(-9.6, 7.85, 0, 13.4, 0.13, 3.92, cream);
  for (const d of [-1, 1]) {
    const map = finishes.outside(d === 1 ? "upper-entrance" : "upper-yard");
    void loadPanorama(finishes, d === 1 ? "upper-entrance" : "upper-yard").then(
      redraw,
    );
    const view = mesh(
      new T.PlaneGeometry(12.8, 2.55),
      new T.MeshBasicMaterial({ map }),
      -9.6,
      6.005,
      d * 7.46,
    );
    view.rotation.y = d > 0 ? Math.PI : 0;
    view.castShadow = view.receiveShadow = false;
  }
  // Full-height partitions with an open, trimmed entrance to each studio.
  function wall(x: number, z: number, w: number, d: number) {
    box(x, 5.9, z, w, 3.8, d, cream);
    box(x, 4.43, z, w + 0.02, 0.86, d + 0.02, "#8ba69a");
    box(x, 4.87, z, w + 0.055, 0.06, d + 0.055, oak, wood);
    box(x, 4.07, z, w + 0.05, 0.14, d + 0.05, oak, wood);
    block(x, z, w, d);
  }
  wall(-13.83, 0, 4.36, 0.14);
  wall(-6.15, 2.4, 6.4, 0.14);
  wall(-6.15, -2.14, 6.4, 0.14);
  for (const [i, r] of studios.entries()) {
    const { x, z, color, name } = r;
    const [lo, hi] = [
      [-7.21, 0],
      [0, 7.21],
      [-2.14, 2.4],
      [2.4, 7.21],
    ][i];
    wall(x, (lo + z - 0.88) / 2, 0.14, z - 0.88 - lo);
    wall(x, (hi + z + 0.88) / 2, 0.14, hi - z - 0.88);
    box(x, 7.16, z, 0.14, 1.3, 1.8, cream);
    for (const s of [-1, 1])
      board(x, 5.26, z + s * 0.88, 0.24, 2.52, 0.11, color);
    board(x, 6.5, z, 0.24, 0.14, 1.92, color);
    const side = i < 2 ? 1 : -1;
    sign(name, x + 0.095 * side, 6.91, z, (side * Math.PI) / 2, 2.08, color);
    const cx = i < 2 ? -13.9 : -5.94,
      cz = (lo + hi) / 2;
    box(cx, 4.014, cz, 3.13, 0.027, 3.27, color, finishes.cloth);
    for (const dx of [-1.46, 1.46])
      box(cx + dx, 4.029, cz, 0.023, 0.004, 3.1, cream);
    if (i !== 3) {
      board(cx, 4.78, cz, 1.42, 0.09, 2.14, "#dca76e");
      for (const dx of [-0.6, 0.6])
        for (const dz of [-0.96, 0.96])
          board(cx + dx, 4.39, cz + dz, 0.088, 0.78, 0.088, oak);
      block(cx, cz, 1.44, 2.16);
      for (let j = 0; j < 5; j++) {
        const tint = ["#ae5241", "#dfac53", "#648c80", "#48617c", "#dcd6ba"][j];
        if (i === 0)
          cyl(cx - 0.45 + j * 0.23, 4.92, cz, 0.073, 0.06, 0.19, tint);
        if (i === 1)
          cyl(
            cx - 0.44 + j * 0.22,
            4.95,
            cz,
            0.09,
            0.09,
            0.25,
            tint,
            finishes.cloth,
          );
        if (i === 2)
          board(
            cx,
            4.86 + j * 0.054,
            cz,
            0.96,
            0.053,
            0.29,
            j % 2 ? oak : "#d3a069",
          );
      }
    } else
      for (let j = 0; j < 5; j++)
        cyl(
          cx + Math.sin(j * 1.257),
          4.09,
          cz + Math.cos(j * 1.257),
          0.29,
          0.3,
          0.16,
          j % 2 ? oak : cream,
          finishes.cloth,
        );
    const wx = i < 2 ? -15.96 : -3.24;
    frame(
      wx,
      5.78,
      cz,
      1.44,
      1.52,
      ["poppy", "fern", "pines", "fern"][i] as "poppy" | "fern" | "pines",
      (side * Math.PI) / 2,
    );
    plant(wx + side * 0.48, 4, cz + 1.54, 1.25);
    block(wx + side * 0.48, cz + 1.54, 0.48, 0.48);
  }
  // Garden-facing exhibition alcove.
  for (let j = 0; j < 3; j++)
    frame(
      -8 + j * 1.82,
      5.78,
      -4.18,
      1.21,
      1.32,
      j === 1 ? "poppy" : "pines",
      Math.PI,
    );
  // The garden gallery continues across the central hallway.

  for (const z of [-6.98, -4.42]) board(-2.94, 5.33, z, 0.36, 2.66, 0.18, oak);
  board(-2.94, 6.65, -5.7, 0.38, 0.16, 2.84, oak);
  for (const z of [-5.7, -2.85, 0, 2.85, 5.7]) {
    board(0, 7.58, z, 5.62, 0.18, 0.15, oak);
    cyl(0, 7.26, z, 0.018, 0.018, 0.58, green);
    cyl(0, 6.9, z, 0.13, 0.36, 0.25, "#d69d4b");
    if (z > -4) {
      frame(-2.56, 5.93, z, 1.32, 1.55, z > 0 ? "fern" : "pines", Math.PI / 2);
      frame(2.76, 5.93, z, 1.32, 1.55, z > 0 ? "pines" : "poppy", -Math.PI / 2);
    }
  }
  connectingDoor(space, finishes, false);
  for (const z of [-5.7, -2.85, 0, 2.85, 5.7]) {
    board(-9.6, 7.63, z, 13.16, 0.22, 0.168, oak);
    cyl(-10.5, 7.31, z, 0.015, 0.015, 0.64, green);
    cyl(-10.5, 6.9, z, 0.114, 0.34, 0.22, "#d69d4b");
  }
}
