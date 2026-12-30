import * as T from "three";
import type { Space, Finishes } from "../architecture";
import { paint } from "../textures";
import { housePlants } from "../interior/plant";

export const settings = ["placemat", "plate", "fork", "spoon", "cup"] as const;
export const served = 8;
export const finished = served + 2 * settings.length;

function sign() {
  return paint(768, 128, (c) => {
    c.fillStyle = "#214c43";
    c.fillRect(0, 0, 768, 128);
    c.strokeStyle = "#edcf8b";
    c.lineWidth = 3;
    c.strokeRect(9, 9, 750, 110);
    c.fillStyle = "#fff6d8";
    c.font = "bold 68px Georgia";
    c.textAlign = "center";
    c.fillText("Garden kitchen", 384, 86);
  });
}

export function kitchen(space: Space, finishes: Finishes) {
  const { scene, box, board, cyl, mesh, surface, block, contact } = space;
  const { cloth } = finishes;
  const green = "#366457",
    cream = "#fff1d2",
    brass = "#d6a35c",
    oak = "#b57846",
    steel = "#bccbcc";
  const plant = housePlants(space, finishes);
  const group = () => {
    const g = new T.Group();
    scene.add(g);
    return g;
  };
  const doors = [group(), group()];
  for (const [i, s] of [-1, 1].entries()) {
    const x = 15 + s * 0.63;
    const door = doors[i];
    door.add(board(x, 1.22, -8.51, 1.26, 2.44, 0.095, green));
    for (const face of [-1, 1]) {
      board(15 + s * 1.25, 1.49, -8.34 + face * 0.22, 0.12, 3, 0.1, green);
      door.add(board(x, 0.56, -8.51 + face * 0.055, 1.05, 0.82, 0.035, oak));
      door.add(
        board(x, 1.67, -8.51 + face * 0.055, 1.05, 1.18, 0.035, "#95b9ac"),
      );
      door.add(board(x, 1.67, -8.51 + face * 0.08, 0.05, 1.18, 0.025, green));
      door.add(board(x, 1.67, -8.51 + face * 0.08, 1.05, 0.05, 0.025, green));
      door.add(
        board(
          15 + s * 0.09,
          1,
          -8.51 + face * 0.105,
          0.042,
          0.32,
          0.045,
          brass,
        ),
      );
    }
  }
  box(15, 2.72, -8.34, 2.6, 0.64, 0.34, green);
  mesh(
    new T.PlaneGeometry(2.42, 0.405),
    new T.MeshBasicMaterial({ map: finishes.texture(sign) }),
    15,
    2.73,
    -8.52,
  ).rotation.y = Math.PI;
  board(15, 0.012, -8.35, 2.6, 0.025, 0.5, oak);
  // A tiled backsplash, cupboards and a continuous work surface.
  for (let i = 0; i < 10; i++) {
    const x = 10.22 + i * 0.736;
    board(x, 0.46, -2.99, 0.73, 0.9, 0.72, green);
    board(x, 0.48, -3.365, 0.675, 0.76, 0.045, "#598271");
    cyl(x, 0.72, -3.411, 0.033, 0.033, 0.06, brass).rotation.x = Math.PI / 2;
    for (let j = 0; j < 3; j++)
      box(
        x,
        1.09 + j * 0.23,
        -2.61,
        0.727,
        0.22,
        0.036,
        (i + j) % 2 ? "#f5e5c4" : "#e6d6b3",
      );
  }
  board(13.55, 0.94, -3.01, 7.44, 0.085, 0.88, cream);
  block(13.55, -3, 7.44, 0.91);
  for (const y of [1.84, 2.46]) {
    board(13.55, y, -2.87, 6.98, 0.065, 0.51, oak);
    for (let j = 0; j < 13; j++) {
      const x = 10.5 + j * 0.5;
      if (j % 5 === 0) {
        plant(x, y + 0.033, -2.88, 0.45);
        continue;
      }
      const h = 0.2 + 0.055 * (j % 3);
      cyl(
        x,
        y + 0.03 + h / 2,
        -2.88,
        0.108,
        0.112,
        h,
        [cream, "#b9613d", green, "#eeb251"][j % 4],
      );
      cyl(x, y + 0.045 + h, -2.88, 0.116, 0.116, 0.045, oak);
    }
  }
  board(10.49, 1.1, -4.31, 1.04, 2.2, 1.26, "#e9dfbc", 0.055);
  for (const y of [0.72, 1.82]) {
    board(11.02, y, -4.31, 0.07, y < 1 ? 1.39 : 0.72, 1.22, cream, 0.03);
    board(11.08, y, -4.78, 0.06, 0.36, 0.065, steel);
  }
  block(10.5, -4.3, 1.12, 1.26);
  space.frame(9.83, 1.85, -6.42, 1.23, 1.49, "fern", Math.PI / 2);
  plant(10.54, 0, -7.41, 1.3);
  for (const x of [12, 14, 16]) {
    cyl(x, 3.04, -5.15, 0.016, 0.016, 0.84, brass);
    cyl(x, 2.57, -5.15, 0.11, 0.34, 0.25, green);
    cyl(x, 2.445, -5.15, 0.32, 0.32, 0.018, cream);
  }
  // Preparation island and sink.
  board(13, 0.45, -5.78, 2.96, 0.89, 1.02, green);
  for (let i = 0; i < 4; i++)
    board(11.92 + i * 0.72, 0.46, -6.304, 0.67, 0.74, 0.04, "#537e69");
  board(13, 0.93, -5.78, 3.16, 0.11, 1.17, oak, 0.032);
  block(13, -5.78, 3.16, 1.17);
  contact(13, 0, -5.78, 4.1, 1.9);
  board(12.22, 0.993, -5.8, 0.87, 0.026, 0.64, steel, 0.012);
  board(12.22, 1.007, -5.8, 0.76, 0.012, 0.51, "#597b80", 0.005);
  cyl(12.22, 1.15, -6.18, 0.022, 0.022, 0.32, steel);
  cyl(12.22, 1.3, -6.04, 0.022, 0.022, 0.32, steel).rotation.x = Math.PI / 2;
  const stream = group();
  stream.add(cyl(12.22, 1.15, -5.89, 0.013, 0.017, 0.27, "#9fdef2"));
  board(13.62, 1, -5.8, 1.34, 0.04, 0.74, "#efc387", 0.018);
  const bowl = group();
  bowl.add(cyl(0, 0.084, 0, 0.231, 0.137, 0.16, "#237776"));
  bowl.add(cyl(0, 0.165, 0, 0.226, 0.226, 0.012, cream));
  const greens = group(),
    slices = group();
  bowl.add(greens, slices);
  const leaf = (
    parent: T.Group,
    x: number,
    y: number,
    z: number,
    i: number,
  ) => {
    const m = mesh(
      new T.SphereGeometry(1, 10, 7),
      surface(["#7db739", "#acc947", "#528934"][i % 3]),
      x,
      y,
      z,
      parent,
    );
    m.scale.set(0.047, 0.021, 0.082);
    m.rotation.set(0.36 * Math.sin(i), i * 2.4, 0.4);
  };
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      r = 0.156 * Math.sqrt(i / 26);
    leaf(greens, Math.cos(a) * r, 0.205 - r * 0.13, Math.sin(a) * r, i);
    if (i % 3 === 0) {
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      slices.add(cyl(x, 0.225, z, 0.036, 0.036, 0.012, "#c5364b"));
      slices.add(cyl(x, 0.232, z, 0.029, 0.029, 0.005, "#fff4de"));
    }
  }
  // Harvest a separate row so the planting lesson retains its own progress.
  board(15, 0.19, -15.86, 1.98, 0.45, 0.93, oak);
  box(15, 0.428, -15.86, 1.87, 0.035, 0.83, "#513423");
  block(15, -15.86, 2, 0.95);
  const lettuce = group(),
    radishes = group();
  for (let i = 0; i < 6; i++) {
    const x = ((i % 3) - 1) * 0.27,
      z = i < 3 ? -0.15 : 0.15;
    for (let j = 0; j < 9; j++)
      leaf(
        lettuce,
        x + 0.067 * Math.sin(j * 2.4),
        0.073,
        z + 0.067 * Math.cos(j * 2.4),
        j,
      );
    mesh(
      new T.SphereGeometry(0.074, 14, 10),
      surface("#c93551"),
      x,
      0.043,
      z,
      radishes,
    );
    for (let j = 0; j < 4; j++) leaf(radishes, x, 0.127, z, j);
  }
  const places = [-7.58, -9.82].map((x) => {
    const parts = settings.map(() => group());
    const [mat, plate, fork, spoon, cup] = parts;
    mat.add(box(x, 0.817, -11.98, 0.812, 0.012, 0.53, "#548478", cloth));
    for (const side of [-1, 1])
      mat.add(box(x + side * 0.366, 0.824, -11.98, 0.014, 0.002, 0.529, cream));
    plate.add(cyl(x, 0.839, -11.93, 0.155, 0.125, 0.027, cream));
    plate.add(cyl(x, 0.854, -11.93, 0.124, 0.12, 0.005, "#e4d6bc"));
    for (const [item, dx] of [
      [fork, -0.223],
      [spoon, 0.223],
    ] as const) {
      item.add(board(x + dx, 0.836, -11.895, 0.022, 0.016, 0.19, steel));
    }
    for (let i = 0; i < 4; i++)
      fork.add(
        box(x - 0.238 + i * 0.01, 0.836, -12.012, 0.006, 0.012, 0.06, steel),
      );
    fork.add(box(x - 0.223, 0.836, -11.985, 0.037, 0.012, 0.018, steel));
    mesh(
      new T.SphereGeometry(1, 16, 10),
      surface(steel),
      x + 0.223,
      0.84,
      -12.016,
      spoon,
    ).scale.set(0.032, 0.009, 0.047);
    cup.add(cyl(x + 0.266, 0.892, -12.143, 0.053, 0.041, 0.134, "#bb603c"));
    cup.add(cyl(x + 0.266, 0.96, -12.143, 0.045, 0.045, 0.003, "#713c29"));
    return parts;
  });
  return {
    slide(pos: T.Vector3) {
      const f =
        1 -
        T.MathUtils.smoothstep(
          Math.hypot(pos.x - 15, pos.z + 8.45),
          1.25,
          2.55,
        );
      doors[0].position.x = -1.24 * f;
      doors[1].position.x = 1.24 * f;
    },
    show(step: number) {
      stream.visible = step === 3;
      lettuce.position.set(
        ...((step < 1
          ? [14.54, 0.45, -15.86]
          : step < 4
            ? [12.04, 1.02, -5.79]
            : [13.3, 1.02, -5.79]) as [number, number, number]),
      );
      radishes.position.set(
        ...((step < 2
          ? [15.46, 0.45, -15.86]
          : step < 4
            ? [12.46, 1.02, -5.79]
            : [13.29, 1.02, -5.79]) as [number, number, number]),
      );
      lettuce.visible = step < 5;
      radishes.visible = step < 6;
      if (step === 4) lettuce.position.x = 12.18;
      greens.visible = step >= 5;
      slices.visible = step >= 6;
      if (step >= served) bowl.position.set(-8.13, 0.811, -12);
      else bowl.position.set(13.97, 1.022, -5.8);
      bowl.rotation.y = step >= 7 ? 1.4 : 0;
      places.forEach((items, i) =>
        items.forEach(
          (g, j) => (g.visible = step > served + i * settings.length + j),
        ),
      );
    },
  };
}
