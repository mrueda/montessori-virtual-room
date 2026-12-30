import * as T from "three";
import type { Space, Finishes } from "../architecture";
import { paint, plaster, randomSequence } from "../textures";
import { limestone } from "./gardenTextures";

const sides = [-1, 1];
const oak = "#835535",
  pine = "#294e47",
  metal = "#4a5a54",
  cream = "#fff9ec";

// Curved terracotta tiles. Paint the overlaps on the slopes and model
// the curved noses at the eaves, where their silhouette catches the sun.
export function roofTiles() {
  const rand = randomSequence(922);
  return paint(512, 512, (c) => {
    for (let i = 0; i < 8; i++) {
      const x = i * 64;
      const glaze = c.createLinearGradient(x, 0, x + 64, 0);
      [
        "#c37554",
        "#823821",
        "#cb7250",
        "#ef9b6a",
        "#da7546",
        "#71371f",
        "#c37554",
      ].forEach((col, j) => glaze.addColorStop(j / 6, col));
      c.fillStyle = glaze;
      c.fillRect(x, 0, 64, 512);
      for (let j = 0; j < 4; j++) {
        c.fillStyle = rand() < 0.5 ? "#ffbd7922" : "#4622111f";
        c.fillRect(x, j * 128, 64, 128);
        c.fillStyle = "#4a180750";
        c.fillRect(x, j * 128, 64, 7);
        c.fillStyle = "#ffcc918c";
        c.fillRect(x, j * 128 + 125, 64, 3);
      }
    }
  });
}

// The sky and treetops sit in front of the interior joinery. One texture
// covers the whole facade so the reflection continues across the mullions.
export function reflectedTrees() {
  return paint(1536, 256, (c) => {
    const tint = c.createLinearGradient(0, 0, 0, 256);
    tint.addColorStop(0, "#253d5094");
    tint.addColorStop(0.52, "#8aacbc99");
    tint.addColorStop(1, "#b8c5c37c");
    c.fillStyle = tint;
    c.fillRect(0, 0, 1536, 256);
    const rand = randomSequence(486);
    for (let i = 0; i < 5800; i++) {
      const x = 1536 * rand();
      const y =
        95 * Math.sin(x / 135) +
        48 * Math.sin(x / 53) +
        20 * Math.sin(x / 16) +
        151 +
        Math.pow(rand(), 0.8) * 205;
      c.fillStyle = i % 4 ? "#344e4339" : "#96b19038";
      c.beginPath();
      c.ellipse(
        x,
        y,
        5 + rand() * 9,
        5 + rand() * 19,
        rand() * 3,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
  });
}

// Four bays of the study and music rooms, as seen from the courtyard or
// the garden. Build only the side visible from this part of the campus.
export function upperWing(
  space: Space,
  finishes: Finishes,
  face: 1 | -1,
  west = false,
  walkable = false,
) {
  const { box, mesh, cyl } = space;
  const { wood, texture } = finishes;
  const stone = texture(limestone);
  const mid = west ? -9.6 : 9.6,
    z = 7.45,
    width = 13.6;
  const block = (
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    l: number,
    color: string,
    map?: T.Texture,
  ) => box(x, y, face * (z + d), w, h, l, color, map);
  block(mid, 4.24, -0.15, width, 1.04, 0.3, cream, texture(plaster));
  block(mid, 7.57, -0.15, width, 0.64, 0.3, cream, texture(plaster));
  block(mid, 7.63, 0.036, width + 0.12, 0.102, 0.164, "#eedcc1", stone);
  block(mid, 7.735, 0.11, width + 0.19, 0.12, 0.28, cream, stone);
  if (!walkable) block(mid, 5.92, -5.7, width, 4, 0.2, "#837769");
  block(mid, 7.867, -2.96, width, 0.14, 5.64, "#e7d8bd");
  const slope = 0.185;
  // Close the end gables above the plastered side walls. Their silhouette
  // is visible when looking up from the terrace at an oblique angle.
  const gable = new T.Shape();
  gable.moveTo(0, 7.901);
  gable.lineTo(z, 7.901);
  gable.lineTo(0, 7.901 + z * Math.tan(slope));
  gable.closePath();
  for (const dir of sides) {
    const x = mid + dir * (width / 2 - 0.138);
    if (walkable && face === -1 && dir === 1) {
      block(x, 5.85, -5.375, 0.276, 4.15, 4.15, "#f1e7d5", texture(plaster));
      block(x, 7.29, -1.65, 0.276, 1.27, 3.3, "#f1e7d5", texture(plaster));
    } else if (!(face === -1 && !west && dir === -1))
      block(x, 5.85, -z / 2, 0.276, 4.15, z, "#f1e7d5", texture(plaster));
    mesh(
      new T.ExtrudeGeometry(gable, { depth: 0.265, bevelEnabled: false }),
      space.surface("#e6d6c3"),
      x + face * 0.1325,
      0,
      0,
    ).rotation.y = (-face * Math.PI) / 2;
    block(x, 5.98, -0.19, 0.405, 3.54, 0.48, "#eddcc9", stone);
    block(x, 5.98, -0.5, 0.098, 3.54, 0.11, metal);
  }

  const glass = new T.MeshBasicMaterial({
    map: texture(reflectedTrees),
    transparent: true,
    depthWrite: false,
  });
  for (let i = 0; i <= 4; i++) {
    // Match the four 3.2 m bays of the walkable upper floor. Looking
    // through the glazing, the pendants and beams shift with the viewer.
    const pier = mid - 6.4 + i * 3.2;
    block(pier, 6.005, -0.15, 0.36, 2.49, 0.3, "#fbefdc", stone);
    if (i === 4) break;
    const x = pier + 1.6;
    block(x, 4.745, 0.022, 3.03, 0.12, 0.43, "#f8e6c6", stone);
    block(x, 4.656, 0.018, 2.91, 0.068, 0.25, "#bba288", stone);
    block(x, 7.293, 0.026, 3.02, 0.112, 0.37, "#f7e5cd", stone);
    block(x, 7.174, 0.01, 2.846, 0.14, 0.101, pine, wood);
    block(x, 4.851, -0.041, 2.846, 0.135, 0.14, pine, wood);
    for (const dir of sides) {
      block(x + dir * 1.374, 6.015, -0.03, 0.106, 2.45, 0.16, pine, wood);
      block(x + dir * 1.434, 6.015, 0.026, 0.064, 2.45, 0.078, oak, wood);
    }
    for (const u of [-0.67, 0, 0.67])
      block(x + u, 6.022, -0.042, 0.061, 2.31, 0.109, pine, wood);
    block(x, 6.574, -0.035, 2.72, 0.075, 0.117, pine, wood);
    block(x, 6.619, -0.046, 2.64, 0.018, 0.104, "#ab8b6a", wood);
    const glazing = new T.PlaneGeometry(2.84, 2.36),
      uv = glazing.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) / 4);
    const pane = mesh(glazing, glass, x, 6.012, face * (z - 0.11));
    if (face < 0) pane.rotation.y = Math.PI;
    pane.castShadow = pane.receiveShadow = false;
    const lampZ = face * (z - 2.15);
    cyl(x, 7.342, lampZ, 0.015, 0.015, 1.02, metal, undefined, 6);
    cyl(x, 6.765, lampZ, 0.12, 0.34, 0.24, pine, undefined, 12);
    cyl(x, 6.623, lampZ, 0.331, 0.331, 0.04, "#eab772", undefined, 12);
    block(x, 7.749, -2.61, 0.14, 0.17, 5.12, oak, wood);
    if (walkable) continue;
    block(x, 5.69, -5.53, 2.06, 1.85, 0.2, i % 2 ? pine : "#7e5439");
    for (const h of [5.06, 5.47, 5.88, 6.29])
      block(x, h, -5.422, 2.08, 0.06, 0.12, "#cb9666", wood);
  }

  // Clay tiles, exposed rafter tails and a weathered metal gutter.
  const eave = 8.07;
  const depth = eave / Math.cos(slope);
  const roof = box(
    mid,
    7.92 + (Math.sin(slope) * depth) / 2,
    (face * eave) / 2,
    width + 1,
    0.16,
    depth,
    "#e4d7ce",
    texture(roofTiles),
  );
  roof.rotation.x = face * slope;
  const uv = roof.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * 10, uv.getY(i) * 6);
  block(mid, 7.798, 0.536, width + 1, 0.195, 0.162, oak, wood);
  for (const dir of sides) {
    block(
      mid + dir * (width / 2 + 0.427),
      7.796 + (depth * Math.sin(slope)) / 2,
      -z / 2 + 0.31,
      0.154,
      0.198,
      depth,
      oak,
      wood,
    ).rotation.x = face * slope;
  }
  for (let i = 0; i < 25; i++) {
    block(
      mid - 6.96 + i * 0.58,
      7.707,
      0.223,
      0.118,
      0.145,
      0.543,
      oak,
      wood,
    ).rotation.x = face * 0.19;
  }
  block(mid, 7.846, 0.642, width + 1.06, 0.125, 0.129, metal);
  for (const dir of sides) {
    const x = mid + dir * 6.66;
    block(x, 7.811, 0.384, 0.095, 0.105, 0.51, metal);
    block(x, 6.022, 0.146, 0.093, 3.54, 0.092, metal);
    for (const y of [4.57, 6.17, 7.51])
      block(x, y, 0.115, 0.129, 0.054, 0.21, "#6b786d");
  }
  block(mid, 7.901, 0.711, width + 1.065, 0.036, 0.048, "#71847b");
}
