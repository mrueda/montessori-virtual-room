import * as T from "three";
import type { Space, Finishes } from "../architecture";
import { paint } from "../textures";
import { crops, type House } from "./greenhouseState";

export function greenhouse(
  space: Space,
  finishes: Finishes,
  glass: T.Material,
  vents: T.Group[],
) {
  const { scene, mesh, board, box, cyl, block, surface } = space;
  const pine = "#31594c",
    ivory = "#fff1cd",
    brass = "#d49945",
    rust = "#c06c43";
  const group = () => {
    const g = new T.Group();
    scene.add(g);
    return g;
  };
  const z = -28.36;
  const doors = [-1, 1].map((s) => {
    const g = group();
    g.add(
      mesh(new T.PlaneGeometry(0.79, 2.25), glass, 0.405 * s, 1.18, z + 0.18),
    );
    for (const x of [0.041, 0.774])
      g.add(board(x * s, 1.18, z + 0.18, 0.077, 2.31, 0.082, pine));
    for (const y of [0.11, 0.89, 2.28])
      g.add(board(0.405 * s, y, z + 0.18, 0.78, 0.103, 0.08, pine));
    for (const f of [-1, 1])
      g.add(
        cyl(s * 0.104, 1.12, z + 0.18 + f * 0.08, 0.025, 0.025, 0.29, brass),
      );
    return g;
  });
  const label = (
    title: string,
    x: number,
    y: number,
    d: number,
    width: number,
  ) => {
    const map = paint(512, 116, (c) => {
      c.fillStyle = pine;
      c.fillRect(0, 0, 512, 116);
      c.strokeStyle = ivory;
      c.lineWidth = 4;
      c.strokeRect(7, 7, 498, 102);
      c.fillStyle = ivory;
      c.textAlign = "center";
      c.font = "bold 66px Georgia";
      c.fillText(title, 256, 80, 480);
    });
    mesh(
      new T.PlaneGeometry(width, width * 0.227),
      new T.MeshBasicMaterial({ map }),
      x,
      y,
      d,
    );
  };
  label("Greenhouse", 0, 2.63, z + 0.1, 1.47);
  const depth = -32.02;
  board(0, 0.84, depth, 3.35, 0.098, 1, "#bc814c");
  board(0, 0.34, depth, 3.22, 0.065, 0.84);
  box(0, 0.889, depth, 2.01, 0.002, 0.67, "#dbc698", finishes.cloth);
  block(0, depth, 3.35, 1);
  for (const x of [-1.52, 1.52])
    for (const d of [-0.36, 0.36])
      board(x, 0.45, depth + d, 0.095, 0.8, 0.095, pine);
  // Watering can, curved handle and spout.
  cyl(-1.32, 1.05, depth, 0.149, 0.16, 0.32, "#408583");
  mesh(
    new T.TorusGeometry(0.144, 0.021, 8, 24),
    surface(pine),
    -1.32,
    1.23,
    depth,
  );
  cyl(-1.09, 1.12, depth, 0.028, 0.052, 0.32, pine).rotation.z = -0.9;
  cyl(-0.961, 1.224, depth, 0.067, 0.033, 0.06, brass).rotation.z = -0.9;
  for (let j = 0; j < 4; j++)
    cyl(1.34, 0.99 + j * 0.061, depth, 0.146, 0.1, 0.19, rust);
  board(1.29, 1.27, depth, 0.05, 0.57, 0.055, brass).rotation.z = -0.25;
  const blade = mesh(
    new T.SphereGeometry(1, 12, 10),
    surface("#a8b7b2"),
    1.39,
    1.56,
    depth,
  );
  blade.scale.set(0.074, 0.124, 0.021);
  blade.rotation.z = -0.25;
  for (let i = 0; i < 5; i++)
    cyl(-1.24 + i * 0.31, 0.504, depth, 0.14, 0.1, 0.26, rust);
  const pots = crops.map((name, i) => {
    const x = (i - 1) * 0.64;
    label(name, x, 0.778, depth + 0.505, 0.528);
    const pot = group();
    pot.position.set(x, 0.89, depth);
    pot.add(
      cyl(0, 0.119, 0, 0.179, 0.124, 0.238, rust),
      cyl(0, 0.227, 0, 0.196, 0.196, 0.052, "#df895b"),
      cyl(0, 0.255, 0, 0.176, 0.176, 0.01, "#503324"),
    );
    const plant = group(),
      fruit = group(),
      flowers = group();
    plant.add(fruit, flowers);
    const height = i === 2 ? 0.35 : 0.89;
    plant.add(cyl(0, height / 2, 0, 0.009, 0.017, height, pine));
    const ball = (
      g: T.Group,
      x: number,
      y: number,
      z: number,
      color: string,
    ) => {
      return mesh(new T.SphereGeometry(1, 12, 9), surface(color), x, y, z, g);
    };
    for (let j = 0; j < 10; j++) {
      const a = j * 2.4,
        y = height * (0.18 + 0.08 * j),
        x = 0.114 * Math.sin(a),
        d = 0.114 * Math.cos(a);
      const leaf = ball(plant, x, y, d, j % 2 ? "#70943c" : "#3f793d");
      leaf.scale.set(0.074, 0.019, 0.15);
      leaf.rotation.set(0.24, a, 0.15, "YXZ");
      if (j % 2 === 0) {
        const f = ball(
          fruit,
          x,
          y - 0.044,
          d + 0.073,
          i === 1 ? "#467839" : i === 2 ? "#c43141" : "#df4a2d",
        );
        f.scale.set(i === 1 ? 0.036 : 0.058, i === 1 ? 0.128 : 0.065, 0.052);
        for (let k = 0; k < 5; k++)
          ball(
            flowers,
            x + 0.03 * Math.sin(k * 1.257),
            y + 0.03 * Math.cos(k * 1.257),
            d + 0.09,
            i === 2 ? ivory : "#ffc646",
          ).scale.setScalar(0.024);
      }
    }
    const seed = group();
    for (let n = -1; n <= 1; n++)
      ball(seed, x + n * 0.05, 1.157, depth, ivory).scale.set(
        0.015,
        0.008,
        0.01,
      );
    return (p: House["plants"][number]) => {
      const scale = p.large ? 1.32 : 1;
      pot.scale.setScalar(scale);
      plant.position.set(x, 0.89 + 0.255 * scale, depth);
      seed.visible = p.growth === 1;
      plant.visible = p.growth >= 2;
      plant.scale.setScalar(Math.min(1, (p.growth - 1) / 6));
      flowers.visible = p.growth === 6;
      fruit.visible = p.growth >= 7;
      fruit.scale.setScalar(p.growth === 7 ? 0.5 : 1);
      plant.rotation.z = p.water < 30 ? 0.19 : 0;
    };
  });
  let opening = 0,
    previous = 0,
    requested = false;
  return {
    show(h: House) {
      requested = h.vents;
      pots.forEach((p, i) => p(h.plants[i]));
    },
    draw(pos: T.Vector3, t: number, reduced: boolean) {
      const open =
        1 - T.MathUtils.smoothstep(Math.hypot(pos.x, pos.z - z), 1.1, 2.12);
      doors.forEach((d, i) => (d.position.x = (i ? 1 : -1) * 0.83 * open));
      const end = requested ? 1 : 0;
      if (opening === end) return false;
      const delta = reduced ? 1 : previous ? (t - previous) / 700 : 0;
      opening += T.MathUtils.clamp(end - opening, -delta, delta);
      previous = opening === end ? 0 : t;
      vents.forEach((v, i) => (v.rotation.z = (i ? 1 : -1) * 0.64 * opening));
      return opening !== end;
    },
  };
}
