import { foliage, orchard } from "./orchard";
import { garden } from "./garden";
import { grounds } from "./grounds";
import { cutWood, bark } from "./gardenTextures";
import type { Space, Finishes } from "../architecture";
import { facade } from "./facade";
import { housePlants } from "../interior/plant";
import { kitchen } from "./kitchen";
import { rabbitRun } from "./rabbits";

export function buildYard(
  space: Space,
  finishes: Finishes,
  redraw?: () => void,
) {
  const { wood } = finishes;
  const leaves = foliage(space, finishes);
  grounds(space, finishes);
  orchard(space, finishes, leaves);
  const house = garden(space, finishes, leaves);
  leaves.finish();
  const { box, cyl, board, block, contact } = space;
  const plant = housePlants(space, finishes);
  const oak = "#ae7850";
  facade(space, finishes, plant, redraw);
  // Raised bed beside the terrace. Keep the centre clear for group work.
  {
    const x = 5.2,
      z = -13.25;
    block(x, z, 2.8, 1.26);
    contact(x, 0, z, 4.2, 2.1);
    box(x, 0.18, z, 2.72, 0.38, 1.18, "#745536");
    for (const end of [-1, 1]) {
      board(x, 0.213, z + end * 0.62, 2.84, 0.45, 0.096, oak);
      board(x + end * 1.37, 0.213, z, 0.096, 0.45, 1.18, oak);
    }
  }
  // An outdoor work table sheltered by an open pergola.
  for (const x of [-5.3, -12.1])
    for (const z of [-9.8, -14.1]) {
      box(x, 1.53, z, 3.06, 0.2, 0.2, oak, wood).rotation.z = Math.PI / 2;
      box(x, 0.09, z, 0.237, 0.18, 0.237, "#795635");
      contact(x, 0, z, 0.82, 0.82);
      block(x, z, 0.2, 0.2);
    }
  for (const z of [-9.8, -14.1]) board(-8.7, 2.94, z, 7.55, 0.29, 0.2, oak);
  for (let i = 0; i < 17; i++)
    box(
      -12.4 + i * 0.46,
      3.16,
      -11.95,
      5.45,
      0.19,
      0.17,
      "#c09358",
      wood,
    ).rotation.y = Math.PI / 2;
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
    cyl(x, 0.18, z, 0.36, 0.4, 0.46, "#956f4e", finishes.texture(bark), 19);
    cyl(
      x,
      0.42,
      z,
      0.342,
      0.342,
      0.04,
      "#fff5da",
      finishes.texture(cutWood),
      19,
    );
    contact(x, -0.04, z, 1.66, 1.66);
    block(x, z, 0.71, 0.71);
  }
  for (const s of [-1, 1]) {
    for (const h of [0.48, 1])
      box(s * 16.72, h, -21, 0.12, 0.15, 25, oak, wood);
    for (let j = 0; j < 13; j++)
      box(16.72 * s, 0.59, -9 - j * 2, 0.17, 1.27, 0.17, oak, wood);
  }
  for (const h of [0.48, 1]) box(0, h, -33.5, 34, 0.15, 0.13, oak, wood);
  for (let j = -16; j <= 16; j += 2)
    box(j, 0.59, -33.5, 0.17, 1.27, 0.17, oak, wood);
  const food = kitchen(space, finishes);
  food.show(0);
  return { house, rabbits: rabbitRun(space, finishes), food };
}
