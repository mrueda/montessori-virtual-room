import * as T from "three";
import type { Space, Finishes } from "../architecture";
import { threshold } from "./layout";

export function buildYard(space: Space, { wood }: Finishes) {
  const { box, cyl, board, plant, block, mesh, surface, rand, contact } = space;
  const oak = "#ae7850",
    cream = "#f9edcf";
  // A continuous stone terrace at the threshold, with a path around the lawn.
  box(0, -0.17, -21, 36, 0.26, 25, "#9bae6e");
  box(0, -0.042, -11.5, 34, 0.04, 6, "#b09a7a");
  for (let i = 0; i < 34; i++)
    for (let j = 0; j < 6; j++)
      box(
        i - 16.5,
        -0.016,
        -9 - j,
        0.993,
        0.032,
        0.993,
        ["#dbbe97", "#e3caac", "#e7d0ac", "#dec6a3"][Math.floor(rand() * 4)],
      );
  for (const x of [-8, 8]) box(x, -0.025, -22.3, 2, 0.045, 15.6, "#dcb98b");
  box(0, -0.024, -30, 18, 0.05, 1.82, "#dcb98b");
  // School facade and a deep timber lintel frame the open passage.
  for (const s of [-1, 1]) {
    box(10 * s, 2, threshold + 0.14, 14.9, 4, 0.27, "#f2dfbe");
    box(10 * s, 0.39, threshold - 0.04, 14.9, 0.78, 0.1, "#a97657");
    board(10 * s, 3.88, threshold - 0.16, 14.96, 0.21, 0.53, oak);
    for (const x of [4.5, 8, 11.5, 15]) {
      box(x * s, 1.99, threshold - 0.04, 2.52, 1.84, 0.12, "#829fa2");
      for (const d of [-1.27, 0, 1.27])
        box(x * s + d, 1.99, threshold - 0.144, 0.09, 1.95, 0.11, cream);
      for (const h of [1.06, 2.12, 2.94])
        box(x * s, h, threshold - 0.15, 2.65, 0.094, 0.14, cream);
      board(x * s, 1, threshold - 0.21, 2.84, 0.11, 0.44, oak);
    }
    board(s * 2.51, 1.8, threshold, 0.21, 3.6, 0.33, oak);
    plant(2.93 * s, 0, threshold - 0.64, 2.27);
    block(2.93 * s, threshold - 0.64, 0.62, 0.62);
  }
  board(0, 3.48, threshold, 5.33, 0.34, 0.48, oak);
  // Raised beds beside the terrace. Keep the centre clear for group work.
  for (const x of [5.6, 10.5, 14.1]) {
    const z = -13.25;
    block(x, z, 2.8, 1.26);
    box(x, 0.18, z, 2.72, 0.38, 1.18, "#745536");
    for (const end of [-1, 1]) {
      board(x, 0.213, z + end * 0.62, 2.84, 0.45, 0.096, oak);
      board(x + end * 1.37, 0.213, z, 0.096, 0.45, 1.18, oak);
    }
    for (let i = 0; i < 18; i++) {
      const xx = x - 1.18 + (i % 9) * 0.3,
        zz = z + (i % 2 ? 0.28 : -0.24);
      bush(xx, 0.48, zz, 0.18, 0.22, 0.19, i % 2 ? "#71974e" : "#69864d");
      bush(
        xx,
        0.68 + rand() * 0.16,
        zz,
        0.088,
        0.092,
        0.091,
        ["#c65936", "#e9ac37", "#fff8e4"][i % 3],
      );
    }
  }
  // An outdoor work table sheltered by an open pergola.
  for (const x of [-5.3, -12.1])
    for (const z of [-9.8, -14.1]) {
      box(x, 1.53, z, 0.2, 3.06, 0.2, oak, wood);
      block(x, z, 0.2, 0.2);
    }
  for (const z of [-9.8, -14.1]) board(-8.7, 2.94, z, 7.55, 0.29, 0.2, oak);
  for (let i = 0; i < 17; i++)
    box(-12.4 + i * 0.46, 3.16, -11.95, 0.17, 0.19, 5.45, "#c09358", wood);
  for (const z of [-10.8, -12, -13.2]) {
    const h = z === -12 ? 0.76 : 0.43;
    board(-8.7, h, z, 4.32, 0.1, h, oak);
    for (const x of [-10.54, -6.86]) board(x, h / 2, z, 0.17, h, h - 0.09);
    contact(-8.7, 0, z, 5.9, 1.45);
    block(-8.7, z, 4.3, h);
  }
  plant(-8.7, 0.81, -12, 0.75);
  for (let i = 0; i < 10; i++) {
    const a = (2 * Math.PI * i) / 10,
      x = 11.9 + 2.55 * Math.cos(a),
      z = -22.9 + 2.55 * Math.sin(a);
    cyl(x, 0.18, z, 0.36, 0.4, 0.46, "#93613b", wood, 12);
    cyl(x, 0.42, z, 0.342, 0.342, 0.04, "#e7c68f", wood, 12);
    block(x, z, 0.71, 0.71);
  }
  // A low fence and layered orchard enclose the yard. Low-poly crowns use
  // flat normals, so they read as volumes from both sides of the garden.
  function bush(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
  ) {
    const m = mesh(new T.DodecahedronGeometry(1), surface(color), x, y, z);
    m.scale.set(w, h, d);
    m.rotation.y = rand() * Math.PI;
    return m;
  }
  function tree(x: number, z: number, k: number) {
    const bark = "#866042";
    cyl(x, 1.51 * k, z, 0.16 * k, 0.29 * k, 3.16 * k, bark, wood, 10);
    block(x, z, 0.53 * k, 0.53 * k);
    contact(x, -0.04, z, 3 * k, 3 * k);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.39,
        dx = Math.sin(a) * k,
        dz = Math.cos(a) * k;
      const h = (1.34 + 0.3 * rand()) * k;
      const limb = cyl(
        x + dx / 2,
        1.75 * k + h / 2,
        z + dz / 2,
        0.055 * k,
        0.132 * k,
        Math.hypot(k, h),
        bark,
        wood,
        7,
      );
      limb.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(dx, h, dz).normalize(),
      );
      bush(
        x + dx,
        1.94 * k + h,
        z + dz,
        1.5 * k,
        1.37 * k,
        1.45 * k,
        ["#689456", "#699b62", "#8eaa56", "#719747", "#88a567"][i],
      );
    }
    bush(x, 4.56 * k, z, 1.88 * k, 1.52 * k, 1.8 * k, "#91ae61");
  }
  for (const s of [-1, 1]) {
    for (const h of [0.48, 1])
      box(s * 16.72, h, -21, 0.12, 0.15, 25, oak, wood);
    for (let j = 0; j < 13; j++) {
      box(16.72 * s, 0.59, -9 - j * 2, 0.17, 1.27, 0.17, oak, wood);
      bush(s * 17.65, 0.5, -9 - j * 2, 1.11, 1.35, 1.61, "#709254");
    }
    for (const z of [-17, -26.1, -31.6])
      tree(14.86 * s, z, 1.1 + rand() * 0.26);
    for (let i = 0; i < 8; i++)
      tree(s * (20 + rand() * 3), -5 - 5 * i, 1 + rand() * 0.79);
  }
  for (const h of [0.48, 1]) box(0, h, -33.5, 34, 0.15, 0.13, oak, wood);
  for (let j = -16; j <= 16; j += 2) {
    box(j, 0.59, -33.5, 0.17, 1.27, 0.17, oak, wood);
    bush(j, 0.6, -34.5, 1.42, 1.28, 1.27, "#739461");
    if (j % 4 === 0) tree(j, -37 - rand() * 3, 1.2 + rand() * 0.76);
  }
  for (const [x, z, k] of [
    [-5, -19, 1.36],
    [-11.75, -24.4, 1.3],
    [5.3, -25.1, 1.22],
    [-7, -32.1, 1.04],
    [9, -32, 1.06],
  ])
    tree(x, z, k);
  for (let j = -4; j <= 4; j++)
    bush(j * 12, -1, -50 - rand() * 6, 16, 6 + rand() * 4, 11, "#99b69a");
}
