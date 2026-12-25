import * as T from "three";
import {
  buildSpace,
  roomTints,
  type Space,
  type Finishes,
} from "../architecture";
import { doors, threshold, hallWidth } from "./layout";
import { buildYard } from "./yard";

function plaque(name: string, ages: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 224;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#fff6de";
  c.fillRect(0, 0, 768, 224);
  c.textAlign = "center";
  c.fillStyle = "#334e3c";
  c.font = "bold 60px Georgia, serif";
  c.fillText(name, 384, 94, 710);
  c.font = "46px system-ui";
  c.fillText(ages, 384, 173);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function hallway(space: Space, { wood, cloth }: Finishes) {
  const {
    box,
    board,
    mesh,
    surface,
    target,
    frame,
    cyl,
    plant,
    block,
    contact,
  } = space;
  const trim = "#fbf0d7",
    oak = "#af8055",
    green = "#92a68c";
  box(0, -0.07, 0, hallWidth * 2, 0.1, 17, oak);
  for (let i = 0; i < 24; i++)
    box(
      ((i + 0.5) * 5.1) / 24 - hallWidth,
      -0.014,
      0,
      5.1 / 24 - 0.002,
      0.028,
      17,
      ["#ddba89", "#e3c195", "#edc994"][i % 3],
      wood,
    );
  box(0, 0.008, 0, 1.66, 0.012, 15.3, "#aa7253", cloth);
  for (const s of [-1, 1]) {
    box(s * 0.74, 0.016, 0, 0.045, 0.009, 15.25, trim);
    box(s * 0.68, 0.016, 0, 0.016, 0.009, 15.25, trim);
    box(s * (hallWidth + 0.087), 1.81, 0, 0.17, 3.62, 17, trim);
    box(s * 2.52, 0.46, 0, 0.06, 0.92, 17, green);
    for (const y of [0.08, 0.95])
      board(s * 2.47, y, 0, 0.1, 0.095, 17, "#758c75");
    box(s * 1.72, 3.54, 0, 1.75, 0.15, 17, trim);
    box(s * 0.85, 3.56, 0, 0.12, 0.25, 17, oak, wood);
    for (const z of [-3.02, 2.1, 7.05]) {
      frame(
        s * 2.49,
        1.88,
        z,
        0.94,
        1.13,
        z < 0 ? "fern" : z > 5 ? "poppy" : "pines",
        (-s * Math.PI) / 2,
      );
      if (z > 6) continue;
      const x = s * 2.22;
      board(x, 0.46, z, 0.5, 0.08, 1.72, "#c9935f");
      for (const end of [-0.77, 0, 0.77])
        board(x, 0.21, z + end, 0.43, 0.42, 0.055);
      contact(x, 0, z, 1.05, 2.34);
      block(x, z, 0.53, 1.72);
      plant(s * 2.16, 0, z + 1.31, 1.45);
      block(x, z + 1.31, 0.45, 0.45);
    }
  }
  for (const { age, x, z, name, ages } of doors) {
    const s = Math.sign(x);
    target(age, x, 1.15, z, 0.2, 2.3, 1.38);
    board(s * 2.434, 1.18, z, 0.13, 2.36, 1.48, oak);
    for (const y of [0.51, 1.68])
      board(
        s * 2.36,
        y,
        z,
        0.04,
        y === 0.51 ? 0.8 : 1.19,
        1.18,
        roomTints[age],
      );
    for (const d of [-0.78, 0.78])
      board(s * 2.407, 1.22, z + d, 0.19, 2.44, 0.102, "#926442");
    board(s * 2.4, 2.43, z, 0.2, 0.13, 1.72, "#926442");
    const sign = mesh(
      new T.PlaneGeometry(1.13, 0.33),
      surface("#ffffff", plaque(name, ages)),
      s * 2.332,
      1.65,
      z,
    );
    sign.rotation.y = (-s * Math.PI) / 2;
    board(s * 2.34, 1.024, z + 0.5, 0.12, 0.19, 0.09, "#be954d");
    box(
      s * 2.24,
      1.035,
      z + 0.398,
      0.08,
      0.056,
      0.28,
      "#ddb95c",
      undefined,
      0.02,
    );
  }
  for (let z = -8.35; z < 8.5; z += 2.8) {
    box(0, 3.36, z, 5.1, 0.19, 0.18, oak, wood);
    if (Math.abs(z) < 7 && Math.abs(z % 5.6) < 1) {
      cyl(0, 3.1, z, 0.014, 0.014, 0.5, "#5a5140");
      cyl(0, 2.85, z, 0.13, 0.33, 0.32, "#e1ba7e", cloth);
      cyl(0, 2.694, z, 0.319, 0.319, 0.012, "#fff9e6");
    }
  }
  box(0, 1.81, 8.6, 5.44, 3.62, 0.2, trim);
  box(0, 0.46, 8.46, 5.15, 0.92, 0.08, green);
  board(0, 0.95, 8.435, 5.1, 0.095, 0.102, "#758c75");
  frame(0, 1.95, 8.45, 1.68, 1.29, "pines", Math.PI);
  for (const x of [-1.76, 1.76]) {
    plant(x, 0, 7.85, 2.18);
    block(x, 7.85, 0.56, 0.58);
  }
  for (const id of ["yard", "hallway"] as const)
    target(id, 0, 2.6, threshold, 3, 0.77, 0.15);
}

export function prepareCampus(scene: T.Scene, finishes: Finishes) {
  const space = buildSpace(scene, finishes);
  hallway(space, finishes);
  buildYard(space, finishes);
  space.finish(7);
  scene.background = new T.Color("#c1deec");
  scene.fog = new T.FogExp2("#f6f0d9", 0.014);
  const sun = new T.DirectionalLight("#fff1d2", 2.05);
  sun.position.set(-15, 30, -21);
  sun.target.position.set(0, 0, -12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    top: 25,
    bottom: -25,
    left: -25,
    right: 25,
    near: 1,
    far: 65,
  });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00015;
  const bounce = new T.DirectionalLight("#fff0d3", 0.6);
  bounce.position.set(2, 2, 4);
  scene.add(
    sun,
    sun.target,
    bounce,
    new T.HemisphereLight("#f4faff", "#f9d4b8", 2.12),
  );
  return { hits: space.hits, obstacles: space.obstacles };
}
