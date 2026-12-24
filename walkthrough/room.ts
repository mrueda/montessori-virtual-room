import type { ProjectId } from "../src/content/en/community";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { art, grain, randomSequence, shade, viewOutside } from "./textures";
import type { AgeGroupId, MaterialId } from "../src/domain/material";

export const MAT = new T.Vector3(-0.54, 0.022, -0.36);
export const STAND = new T.Vector3(-0.72, 0.35, -2.58);
export const side = (size: number) => size * 0.014;
export const LANDING = MAT.clone().add(new T.Vector3(0.298, 0, -0.045));
export const loose = [
  [-0.282, 0.273],
  [-0.47, -0.257],
  [-0.088, 0.273],
  [-0.1, -0.208],
  [-0.474, 0.256],
  [-0.292, 0.01],
  [-0.078, 0.038],
  [-0.489, 0.0],
  [-0.282, -0.232],
  [-0.136, -0.485],
];
export function looseSpot(size: number) {
  const [x, z] = loose[size - 1];
  return MAT.clone().add(new T.Vector3(x, side(size) / 2, z));
}
export function shelfSpot(size: number) {
  const above = ((size + 1) * size) / 2;
  return STAND.clone().add(
    new T.Vector3(0, side(55 - above) + side(size) / 2, 0),
  );
}

type Region = { minX: number; maxX: number; minZ: number; maxZ: number };
export type PointId =
  ProjectId | MaterialId | `guide-${number}` | "science-lab";
export function prepareRoom(
  scene: T.Scene,
  age: AgeGroupId,
  redraw: () => void,
) {
  const primary = age === "3-6y",
    toddler = age === "18m-3y";
  const rand = randomSequence(987);
  const wood = grain(),
    cloth = grain(true),
    shadow = shade(),
    outside = viewOutside();
  const prints = new Map<Parameters<typeof art>[0], T.CanvasTexture>();
  const materials = new Map<string, T.Material>();
  const staticMesh = new T.Group();
  scene.add(staticMesh);
  const hits: T.Mesh[] = [];
  const obstacles: Region[] = [];
  const target = (
    id: PointId,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const mesh = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial({ visible: false }),
    );
    mesh.position.set(x, y, z);
    mesh.userData.id = id;
    hits.push(mesh);
    scene.add(mesh);
    return mesh;
  };
  const block = (x: number, z: number, w: number, d: number) => {
    const r = 0.18;
    obstacles.push({
      minX: x - w / 2 - r,
      maxX: x + w / 2 + r,
      minZ: z - d / 2 - r,
      maxZ: z + d / 2 + r,
    });
  };
  const surface = (color: string, map?: T.Texture) => {
    const key = color + (map?.uuid || "");
    if (!materials.has(key))
      materials.set(
        key,
        new T.MeshStandardMaterial({
          color,
          map: map ?? null,
          roughness: 0.82,
        }),
      );
    return materials.get(key)!;
  };
  const mesh = (
    geometry: T.BufferGeometry,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    parent: T.Object3D = staticMesh,
  ) => {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    map?: T.Texture,
    round = 0,
    parent: T.Object3D = staticMesh,
  ) {
    const geometry = round
      ? new RoundedBoxGeometry(w, h, d, 1, round)
      : new T.BoxGeometry(w, h, d);
    return mesh(geometry, surface(color, map), x, y, z, parent);
  }
  const birch = "#eac18a",
    edge = "#d4a36a",
    cream = "#faf0db",
    sage = {
      "0-18m": "#c7af91",
      "18m-3y": "#9eb7b4",
      "3-6y": "#9da883",
      "6-9y": "#86a2ad",
      "9-12y": "#a08269",
      "12-18y": "#68867e",
    }[age];
  const board = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = birch,
    r = 0.008,
  ) => box(x, y, z, w, h, d, color, wood, r);
  const cyl = (
    x: number,
    y: number,
    z: number,
    top: number,
    bottom: number,
    h: number,
    col: string,
    map?: T.Texture,
    count = 32,
  ) =>
    mesh(
      new T.CylinderGeometry(top, bottom, h, count),
      surface(col, map),
      x,
      y,
      z,
    );
  const oval = (
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    col: string,
  ) => {
    const m = mesh(new T.SphereGeometry(1, 12, 8), surface(col), x, y, z);
    m.scale.set(a, b, c);
    return m;
  };
  const shadeMat = new T.MeshBasicMaterial({
    map: shadow,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
  });
  function contact(x: number, y: number, z: number, w: number, d: number) {
    const m = mesh(new T.PlaneGeometry(w, d), shadeMat, x, y + 0.002, z);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = false;
    m.receiveShadow = false;
    return m;
  }
  function frame(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    kind: Parameters<typeof art>[0],
    rot = 0,
  ) {
    const trim = board(x, y, z, w, h, 0.056, "#a16c46", 0.006);
    trim.rotation.y = rot;
    if (!prints.has(kind)) prints.set(kind, art(kind));
    const print = mesh(
      new T.PlaneGeometry(w - 0.047, h - 0.047),
      surface("#ffffff", prints.get(kind)),
      x + Math.sin(rot) * 0.03,
      y,
      z + Math.cos(rot) * 0.03,
    );
    print.rotation.y = rot;
  }
  // The windows are openings in the wall. Their mullions cast the sun pattern across the floor.
  const back = -3.2,
    front = 4.8;
  const wall = "#fff4dd";
  box(0, 1.75, back - 0.08, 8.52, 3.5, 0.16, wall);
  box(0, 1.75, front + 0.08, 8.52, 3.5, 0.16, wall);
  box(4.28, 1.75, 0.8, 0.16, 3.5, 8, wall);
  box(-4.28, 0.4, 0.8, 0.16, 0.8, 8, wall);
  box(-4.28, 3.21, 0.8, 0.16, 0.58, 8, wall);
  box(0, 3.54, 0.8, 8.6, 0.1, 8.4, cream).castShadow = false;
  box(0, -0.088, 0.8, 8.5, 0.13, 8.05, "#875c3e");
  for (let i = 0; i < 42; i++) {
    const x = -4.1 + i * 0.2;
    let z = back;
    while (z < front - 0.001) {
      const length = Math.min(
        front - z,
        z === back ? 0.52 + rand() * 1.7 : 1.75 + rand() * 0.95,
      );
      const tint = ["#deba91", "#e4c098", "#e9caa4", "#e9c49b", "#dfbd93"][
        Math.floor(rand() * 5)
      ];
      const plank = box(
        x,
        -0.018,
        z + length / 2,
        length - 0.002,
        0.036,
        0.199,
        tint,
        wood,
      );
      plank.rotation.y = Math.PI / 2;
      z += length;
    }
  }
  for (const z of [back + 0.01, front - 0.01]) {
    const s = z < 0 ? 1 : -1;
    box(0, 0.428, z, 8.42, 0.856, 0.036, sage);
    for (let i = 0; i < 14; i++)
      box(i * 0.64 - 4.16, 0.41, z + s * 0.023, 0.038, 0.8, 0.04, "#b2b99a");
    box(
      0,
      0.865,
      z + s * 0.003,
      8.42,
      0.06,
      0.114,
      "#c1c6a9",
      undefined,
      0.008,
    );
    box(0, 0.07, z + s * 0.028, 8.45, 0.14, 0.08, "#daddc2");
    box(0, 3.42, z, 8.42, 0.14, 0.16, cream);
  }
  for (const s of [-1, 1]) {
    const x = s * 4.18;
    box(x, 0.42, 0.8, 0.05, 0.84, 8, sage);
    for (let i = 0; i < 13; i++)
      box(x - s * 0.02, 0.4, -3.04 + i * 0.64, 0.045, 0.8, 0.038, "#b2b99a");
    box(x, 0.865, 0.8, 0.14, 0.06, 8, "#c1c6a9", undefined, 0.008);
    box(x - s * 0.02, 0.07, 0.8, 0.08, 0.14, 8, "#daddc2");
    box(x, 3.42, 0.8, 0.16, 0.14, 8, cream);
  }
  for (const [z, d] of [
    [-2.95, 0.5],
    [-0.34, 0.34],
    [2.12, 0.34],
    [4.62, 0.36],
  ]) {
    box(-4.28, 1.84, z, 0.16, 2.24, d, wall);
  }
  for (const [z, d] of [
    [-1.6, 2.2],
    [0.895, 2.14],
    [3.36, 2.16],
  ]) {
    for (const dir of [-1, 1]) {
      box(
        -4.17,
        1.854,
        z + dir * (d / 2 - 0.022),
        0.18,
        2.224,
        0.1,
        cream,
        undefined,
        0.01,
      );
      box(
        -4.17,
        1.86 + dir * 1.065,
        z,
        0.18,
        0.108,
        d + 0.08,
        cream,
        undefined,
        0.01,
      );
    }
    box(-4.19, 1.85, z, 0.086, 2.12, 0.066, "#fff9ee");
    for (const y of [1.55, 2.33]) box(-4.2, y, z, 0.082, 0.046, d, "#fff9ee");
    board(-4.085, 0.836, z, 0.36, 0.076, d + 0.19, "#fff5db");
    for (const dir of [-1, 1]) {
      for (let f = 0; f < 6; f++) {
        const curtain = cyl(
          -4 + 0.026 * Math.sin(f * 2),
          1.98,
          z + dir * (d / 2 + 0.1 - f * 0.05),
          0.042,
          0.057,
          2.21,
          f % 2 ? "#eee3c5" : "#f5eedb",
          cloth,
          10,
        );
        curtain.castShadow = false;
      }
    }
  }
  // One rail spans all three bays. The curtain folds hang just below it.
  cyl(-4, 3.09, 0.87, 0.023, 0.023, 7.62, "#835c3c").rotation.x = Math.PI / 2;
  for (const z of [-2.84, -0.34, 2.12, 4.58]) {
    board(-4.1, 3.09, z, 0.23, 0.06, 0.066, "#835c3c");
  }

  // Wrap one continuous view around the outside of the window wall. The
  // extra height lets a visitor at the sill look steeply up or down.
  const garden = new T.CylinderGeometry(
    7.5,
    7.5,
    48,
    64,
    1,
    true,
    Math.PI,
    Math.PI,
  );
  const windowView = mesh(
    garden,
    new T.MeshBasicMaterial({ map: outside, side: T.BackSide }),
    -4.15,
    1.65,
    0.8,
  );
  windowView.castShadow = windowView.receiveShadow = false;
  frame(4.15, 1.88, 0.8, 0.84, 1.05, "fern", -Math.PI / 2);
  frame(0.9, primary ? 2.22 : 1.82, front - 0.04, 0.8, 1, "poppy", Math.PI);
  // Low open shelves, short feet and recessed backs.
  function shelf(x: number, z: number, w: number) {
    block(x, z, w, 0.46);
    contact(x, 0.001, z, w * 1.48, 0.93);
    for (const s of [-1, 1]) {
      board(x + s * (w / 2 - 0.02), 0.528, z, 0.042, 0.944, 0.446);
      for (const d of [-0.135, 0.135])
        cyl(
          x + s * (w / 2 - 0.086),
          0.063,
          z + d,
          0.039,
          0.037,
          0.126,
          edge,
          wood,
        );
    }
    board(x, 0.548, z - 0.206, w - 0.064, 0.867, 0.021, "#bb8a55");
    for (const y of [0.123, 0.535, 0.969]) {
      board(x, y, z, w, 0.048, 0.449);
      board(x, y - 0.025, z + 0.199, w - 0.077, 0.032, 0.031, edge, 0.003);
    }
  }
  const baseRing = mesh(
    new T.RingGeometry(0.105, 0.11, 64),
    new T.MeshBasicMaterial({
      color: "#738d73",
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.83,
    }),
    LANDING.x,
    0.024,
    LANDING.z,
    scene,
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.castShadow = false;
  baseRing.visible = false;
  const cubes = Array.from({ length: primary ? 10 : 0 }, (_, i) => {
    const s = side(i + 1);
    const m = mesh(
      new RoundedBoxGeometry(s, s, s, 2, 0.0014),
      new T.MeshStandardMaterial({ color: "#f081a5", roughness: 0.61 }),
      0,
      0,
      0,
      scene,
    );
    m.position.copy(shelfSpot(i + 1));
    m.userData.size = i + 1;
    const drop = mesh(
      new T.PlaneGeometry(s * 2.45, s * 2.45),
      shadeMat.clone(),
      0,
      0,
      0,
      scene,
    );
    drop.visible = false;
    drop.rotation.x = -Math.PI / 2;
    drop.castShadow = false;
    drop.receiveShadow = false;
    return { m, drop };
  });

  function tray(x: number, y: number, z: number, w: number, d: number) {
    board(x, y + 0.012, z, w, 0.024, d, "#e5b678", 0.004);
    for (const s of [-1, 1]) {
      board(
        x + s * (w / 2 - 0.009),
        y + 0.041,
        z,
        0.018,
        0.062,
        d,
        "#d6a165",
        0.003,
      );
      board(
        x,
        y + 0.034,
        z + s * (d / 2 - 0.006),
        w - 0.024,
        0.042,
        0.012,
        edge,
        0.002,
      );
    }
    contact(x, y, z, w * 1.32, d * 1.35);
  }
  function plant(
    x: number,
    y: number,
    z: number,
    size: number,
    color = "#c6784d",
  ) {
    cyl(x, y + 0.12 * size, z, 0.133 * size, 0.099 * size, 0.24 * size, color);
    cyl(x, y + 0.21 * size, z, 0.145 * size, 0.145 * size, 0.05 * size, color);
    cyl(
      x,
      y + 0.24 * size,
      z,
      0.125 * size,
      0.125 * size,
      0.009 * size,
      "#604834",
    );
    contact(x, y, z, 0.46 * size, 0.5 * size);
    for (let i = 0; i < 18; i++) {
      const angle = i * 2.4,
        radius = 0.05 + rand() * 0.22,
        height = 0.16 + rand() * 0.46;
      const dx = Math.cos(angle) * radius,
        dz = Math.sin(angle) * radius;
      const stem = cyl(
        x + dx * size * 0.48,
        y + (0.24 + height * 0.48) * size,
        z + dz * size * 0.48,
        0.0045 * size,
        0.0045 * size,
        Math.hypot(radius, height) * size,
        "#53753e",
        undefined,
        6,
      );
      stem.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(dx, height, dz).normalize(),
      );
      const leaf = oval(
        x + dx * size,
        y + (0.24 + height) * size,
        z + dz * size,
        0.068 * size,
        0.14 * size,
        0.023 * size,
        ["#568158", "#3d7049", "#799349", "#86a668", "#496431"][i % 5],
      );
      leaf.rotation.order = "YXZ";
      leaf.rotation.y = 1.57 - angle;
      leaf.rotation.x = 0.45 + rand();
    }
  }
  plant(-3.654, 0, -2.577, 1.78);
  block(-3.654, -2.577, 0.54, 0.53);
  plant(-3.985, 0.88, -1.23, 0.64, "#f0ca85");
  plant(-4, 0.88, 2.76, 0.7, "#da9271");
  plant(3.63, 0, 3.68, 1.85, "#e2bc85");
  block(3.63, 3.68, 0.64, 0.64);
  function books(x: number, y: number, z: number, num: number) {
    for (let i = 0; i < num; i++) {
      const h = 0.186 + rand() * 0.141,
        w = 0.033 + rand() * 0.04;
      const color = [
        "#8a9e85",
        "#99563e",
        "#d6ae5b",
        "#698695",
        "#edce91",
        "#e48b68",
        "#406055",
      ][i % 7];
      box(x + w / 2, y + h / 2, z, w, h, 0.179, color, undefined, 0.004);
      for (const dy of [0.033, h - 0.038])
        box(x + w / 2, y + dy, z + 0.09, w * 0.84, 0.005, 0.002, "#efcc91");
      x += w + 0.003;
    }
  }
  function chair(x: number, z: number, dir: number) {
    board(x, 0.35, z, 0.449, 0.047, 0.438);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const h = dir === sz ? 0.711 : 0.35;
        board(x + sx * 0.177, h / 2, z + sz * 0.167, 0.043, h, 0.043, edge);
      }
    }
    board(x, 0.634, z + dir * 0.177, 0.448, 0.138, 0.049, birch, 0.014);
    block(x, z, 0.453, 0.445);
    contact(x, 0.001, z, 0.772, 0.706);
  }
  function table(x: number, z: number) {
    board(x, 0.608, z, 1.324, 0.065, 0.887, "#f4cb92", 0.015);
    for (const s of [-1, 1]) {
      board(x, 0.542, z + s * 0.353, 1.201, 0.095, 0.037, edge);
      for (const t of [-1, 1])
        board(x + s * 0.565, 0.295, z + t * 0.345, 0.073, 0.59, 0.073);
    }
    block(x, z, 1.32, 0.89);
    contact(x, 0, z, 2.48, 1.63);
    chair(x - 0.17, z + 0.685, 1);
    chair(x + 0.076, z - 0.69, -1);
  }
  function flowers(x: number, y: number, z: number) {
    cyl(x, y + 0.084, z, 0.055, 0.073, 0.167, "#548f8b");
    cyl(x, y + 0.179, z, 0.038, 0.035, 0.072, "#47817c");
    contact(x, y, z, 0.31, 0.213);
    for (let i = 0; i < 9; i++) {
      const dx = Math.cos(i * 2.4) * 0.111,
        dz = Math.sin(i * 2.4) * 0.093;
      const h = 0.135 + rand() * 0.124;
      const stem = cyl(
        x + dx / 2,
        y + 0.178 + h / 2,
        z + dz / 2,
        0.0027,
        0.0025,
        Math.hypot(0.102, h),
        "#62803b",
        undefined,
        6,
      );
      stem.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(dx, h, dz).normalize(),
      );
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        oval(
          x + dx + 0.022 * Math.cos(a),
          y + 0.172 + h + 0.021 * Math.sin(a),
          z + dz,
          0.017,
          0.017,
          0.011,
          i % 3 ? "#fffae7" : "#e4774a",
        );
      }
      oval(
        x + dx,
        y + 0.172 + h,
        z + dz + 0.01,
        0.015,
        0.015,
        0.013,
        "#e99e38",
      );
    }
  }
  function model(
    id: MaterialId,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    vertical = false,
    interactive = true,
    backwards = false,
  ) {
    const image = new T.TextureLoader().load(
      import.meta.env.BASE_URL + "materials/" + id + ".svg",
      redraw,
    );
    image.colorSpace = T.SRGBColorSpace;
    image.anisotropy = 4;
    board(x, y, z, w, vertical ? d : 0.045, vertical ? 0.045 : d);
    const face = mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshLambertMaterial({ map: image, alphaTest: 0.5 }),
      x,
      y + (vertical ? 0 : 0.024),
      z + (vertical ? (backwards ? -0.024 : 0.024) : 0),
    );
    if (!vertical) face.rotation.x = -Math.PI / 2;
    if (backwards) face.rotation.y = Math.PI;
    face.castShadow = false;
    if (interactive)
      target(
        id,
        x,
        y + (vertical ? 0 : 0.095),
        z,
        w,
        vertical ? d : 0.2,
        vertical ? 0.08 : d,
      );
  }
  if (primary) {
    // Language, maths and geography on the shelves between the doors.
    for (const y of [0.42, 1.04]) board(0, y, 4.52, 3.04, 0.05, 0.4);
    for (const x of [-1.5, 1.5]) board(x, 0.79, 4.52, 0.05, 1.58, 0.4);
    block(0, 4.52, 3.04, 0.4);
    (
      [
        "metal-insets",
        "movable-alphabet",
        "cards-counters",
        "world-puzzle-map",
        "land-water-forms",
      ] as const
    ).forEach((id, i) => {
      model(
        id,
        1 - (i % 3),
        i < 3 ? 1.31 : 0.69,
        4.55,
        0.88,
        0.48,
        true,
        true,
        true,
      );
    });
    for (let i = 0; i < 5; i++)
      for (let j = 0; j <= i; j++)
        box(
          -0.66 - j * 0.16,
          0.49 + i * 0.084,
          4.51,
          0.158,
          0.068,
          0.07,
          j % 2 ? "#366b9c" : "#be4147",
        );
    target("number-rods", -1, 0.69, 4.51, 0.88, 0.47, 0.12);

    frame(-1.95, 1.705, back + 0.04, 0.62, 0.795, "fern");
    frame(-1.16, 1.705, back + 0.04, 0.62, 0.795, "poppy");
    frame(1.42, 1.83, back + 0.04, 0.92, 1.08, "pines");
    shelf(-2.154, -2.826, 2.026);
    shelf(0.525, -2.826, 1.705);
    shelf(2.44, -2.826, 1.835);
    board(STAND.x, 0.186, STAND.z, 0.36, 0.292, 0.36, "#cb9658");
    board(STAND.x, 0.329, STAND.z, 0.428, 0.042, 0.428);
    board(STAND.x, 0.041, STAND.z, 0.387, 0.058, 0.387, edge);
    block(STAND.x, STAND.z, 0.42, 0.42);
    contact(STAND.x, 0.003, STAND.z, 0.85, 0.85);
    target("pink-tower", STAND.x, 0.683, STAND.z, 0.415, 1.04, 0.42);
    block(MAT.x, MAT.z, 2.12, 1.35);
    box(MAT.x, 0.011, MAT.z, 2.12, 0.022, 1.35, "#f6ead0", cloth, 0.009);
    for (const s of [-1, 1]) {
      for (const offset of [0.025, 0.05, 0.072]) {
        box(
          MAT.x + s * (1.06 - offset),
          0.0226,
          MAT.z,
          offset === 0.05 ? 0.019 : 0.005,
          0.001,
          1.347,
          "#839682",
          cloth,
        );
      }
      for (let i = 0; i < 84; i++) {
        box(
          MAT.x + s * 1.067,
          0.006,
          MAT.z - 0.665 + i * 0.016,
          0.026 + rand() * 0.02,
          0.007,
          0.012,
          "#e1d4b8",
        );
      }
    }
    plant(-2.823, 0.993, -2.814, 0.765, "#e7dfc2");
    plant(3.094, 0.993, -2.84, 0.85);
    for (let i = 0; i < 10; i++) {
      const s = (10 - i) * 0.024;
      board(
        -2.94 + 0.012 * i * (21 - i) + s / 2,
        0.56 + s / 2,
        -2.798,
        s,
        s,
        0.321,
        "#925538",
        0.002,
      );
    }
    target("cylinder-blocks", -1.93, 1.08, -2.84, 1.13, 0.3, 0.38);
    target("broad-stair", -2.258, 0.678, -2.798, 1.465, 0.26, 0.38);
    for (let i = 0; i < 10; i++)
      board(
        -2.974 + (10 - i) * 0.07,
        0.168 + i * 0.029,
        -2.75,
        0.14 * (10 - i),
        0.029,
        0.029,
        "#bc3f2a",
        0.002,
      );
    target("red-rods", -2.286, 0.305, -2.75, 1.54, 0.33, 0.32);
    target("color-tablets", 0.145, 1.07, -2.79, 0.66, 0.28, 0.4);
    target("pouring", 0.945, 1.133, -2.79, 0.64, 0.33, 0.4);
    for (const [x, y] of [[0.089, 0.56]]) {
      tray(x, y, -2.801, 0.674, 0.342);
      for (const s of [-1, 1]) {
        cyl(
          x + s * 0.157,
          y + 0.084,
          -2.801,
          0.128,
          0.071,
          0.122,
          "#c18452",
          wood,
        );
        cyl(x + s * 0.157, y + 0.146, -2.801, 0.119, 0.117, 0.002, "#9d5a31");
        if (s === -1)
          for (let i = 0; i < 6; i++)
            oval(
              x + s * 0.157 + Math.sin(i * 1.1) * 0.067,
              y + 0.151,
              -2.8 + Math.cos(i * 1.1) * 0.067,
              0.034,
              0.032,
              0.034,
              "#ecb769",
            );
      }
    }
    target("transferring", 0.09, 0.64, -2.801, 0.71, 0.24, 0.408);
    target("dressing-frame", 0.94, 0.635, -2.801, 0.61, 0.15, 0.38);
    tray(0.102, 0.147, -2.801, 0.693, 0.354);
    for (let i = 0; i < 3; i++)
      box(
        0.103,
        0.202 + 0.032 * i,
        -2.802,
        0.433,
        0.032,
        0.257,
        ["#88a4a8", "#c79170", "#edc680"][i],
        cloth,
        0.009,
      );
    for (let i = 0; i < 2; i++) {
      const x = 0.775 + i * 0.33;
      cyl(x, 0.224, -2.801, 0.137, 0.116, 0.156, "#bb8047", wood);
      for (let n = 0; n < 6; n++)
        cyl(
          x,
          0.173 + n * 0.023,
          -2.801,
          0.126 + n * 0.003,
          0.126 + n * 0.003,
          0.011,
          "#d4a467",
          wood,
        );
      cyl(x, 0.301, -2.801, 0.126, 0.126, 0.006, "#965f34");
      for (let j = 0; j < 5; j++)
        oval(
          x + Math.sin(j * 1.25) * 0.065,
          0.322,
          -2.801 + Math.cos(j * 1.25) * 0.065,
          0.045,
          0.045,
          0.045,
          i ? "#dfbf7d" : "#a5a981",
        );
    }
    books(1.68, 0.56, -2.754, 17);
    books(2.41, 0.147, -2.754, 12);
    for (const [x, y] of [
      [1.958, 0.147],
      [2.97, 0.56],
    ]) {
      box(x, y + 0.108, -2.81, 0.573, 0.216, 0.334, "#bc8b53", cloth, 0.023);
      for (let j = 0; j < 14; j++)
        board(
          x,
          y + 0.022 + j * 0.014,
          -2.81,
          0.58,
          0.008,
          0.342,
          "#d7ad74",
          0.003,
        );
      box(
        x,
        y + 0.157,
        -2.63,
        0.163,
        0.047,
        0.012,
        "#805438",
        undefined,
        0.005,
      );
    }
    books(1.78, 0.993, -2.81, 10);
    board(2.399, 1.128, -2.81, 0.038, 0.27, 0.25, edge);
    board(2.463, 1.011, -2.81, 0.158, 0.036, 0.25, edge);
    table(2.448, 0.006);
    table(-2.753, 1.619);
    flowers(2.83, 0.641, -0.142);

    box(2.23, 0.644, 0.089, 0.605, 0.006, 0.42, "#c2cac2", cloth, 0.002);
    cyl(2.257, 0.66, 0.084, 0.144, 0.123, 0.032, "#fffae3");
    cyl(2.257, 0.678, 0.084, 0.111, 0.111, 0.004, "#ede8d3");
    cyl(2.445, 0.719, -0.041, 0.051, 0.041, 0.148, "#84aab5");
    board(2.059, 0.658, 0.11, 0.017, 0.013, 0.191, "#905e30", 0.006);
    oval(2.059, 0.659, 0.01, 0.024, 0.009, 0.038, "#905e30");
    target("table-setting", 2.231, 0.737, 0.055, 0.8, 0.34, 0.634);
  } else {
    function station(
      x: number,
      z: number,
      w: number,
      d: number,
      h: number,
      top = "#e4b782",
    ) {
      board(x, h - 0.035, z, w, 0.07, d, top, 0.013);
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          board(
            x + a * (w / 2 - 0.07),
            (h - 0.07) / 2,
            z + b * (d / 2 - 0.07),
            0.085,
            h - 0.07,
            0.085,
            "#aa764a",
          );
      block(x, z, w, d);
      contact(x, 0, z, w * 1.35, d * 1.55);
    }
    function rug(x: number, z: number, w: number, d: number, color: string) {
      box(x, 0.014, z, w, 0.028, d, color, cloth, 0.014);
      for (const side of [-1, 1])
        for (const gap of [0.075, 0.115])
          box(
            x,
            0.029,
            z + side * (d / 2 - gap),
            w - 0.05,
            0.002,
            0.013,
            cream,
          );
    }
    function lowShelf(x: number, w: number, h: number) {
      station(x, -2.8, w, 0.57, h);
      board(x, 0.09, -2.8, w, 0.048, 0.57);
      board(x, h / 2, -3.06, w, h - 0.1, 0.036, "#b48657");
    }
    function panel(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      label: string,
      sub: string,
    ) {
      board(x, y, z, w, h, 0.05, "#aa794d");
      const canvas = document.createElement("canvas");
      canvas.width = 960;
      canvas.height = Math.round((960 * h) / w);
      const c = canvas.getContext("2d")!;
      c.fillStyle = "#294a40";
      c.fillRect(0, 0, 960, canvas.height);
      c.textAlign = "center";
      c.fillStyle = "#f8efdc";
      c.font = "italic 76px Georgia";
      c.fillText(label, 480, canvas.height * 0.47, 850);
      c.font = "37px system-ui";
      c.fillStyle = "#d8d9b8";
      c.fillText(sub, 480, canvas.height * 0.72, 830);
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      mesh(
        new T.PlaneGeometry(w - 0.07, h - 0.07),
        surface("#ffffff", map),
        x,
        y,
        z + 0.03,
      ).castShadow = false;
    }
    function notebook(x: number, y: number, z: number) {
      for (const sign of [-1, 1]) {
        box(x + sign * 0.118, y + 0.012, z, 0.23, 0.024, 0.31, cream);
        for (let i = 0; i < 8; i++)
          box(
            x + sign * 0.118,
            y + 0.025,
            z + i * 0.026 - 0.09,
            0.17,
            0.002,
            0.003,
            "#b7bda8",
          );
      }
      board(x + 0.275, y + 0.01, z, 0.015, 0.017, 0.24, "#d39338");
    }
    if (age === "0-18m") {
      rug(-1.2, -0.3, 3.55, 2.38, "#b7c8b7");
      lowShelf(-2.04, 2.33, 0.43);
      books(-3, 0.114, -2.72, 6);
      for (let i = 0; i < 3; i++)
        oval(
          -2.6 + i * 0.32,
          0.54,
          -2.78,
          0.106,
          0.106,
          0.106,
          ["#bd7350", "#d8ab56", "#6b9076"][i],
        );
      board(0.35, 0.68, -3.08, 2.1, 1.1, 0.07);
      box(0.35, 0.68, -3.03, 1.98, 0.97, 0.04, "#c7dcda");
      board(0.35, 0.49, -2.89, 2.16, 0.045, 0.045);
      for (const x of [-0.61, 1.31]) board(x, 0.49, -2.97, 0.055, 0.05, 0.17);
      for (let i = 0; i < 5; i++) {
        const x = -1.52 + i * 0.21,
          h = 1.17 + i * 0.092;
        cyl(x, (3.47 + h) / 2, -0.42, 0.002, 0.002, 3.47 - h, "#987f62");
        oval(
          x,
          h,
          -0.42,
          0.088,
          0.088,
          0.088,
          ["#366357", "#4c796b", "#749988", "#90bba3", "#b9d1b4"][i],
        );
      }
      rug(2.52, -1.7, 1.83, 1.92, "#e4c59c");
      box(2.5, 0.32, -1.85, 0.89, 0.54, 0.85, "#b17754", cloth, 0.1);
      box(2.5, 0.86, -2.18, 0.92, 0.99, 0.22, "#ce9269", cloth, 0.09);
      for (const side of [-1, 1])
        box(
          2.5 + side * 0.43,
          0.56,
          -1.86,
          0.19,
          0.56,
          0.81,
          "#d8a47a",
          cloth,
          0.08,
        );
      block(2.5, -1.85, 1, 0.95);
      station(1.56, -1.81, 0.55, 0.55, 0.57);
      flowers(1.56, 0.57, -1.8);
      frame(2.5, 1.97, -3.13, 0.77, 0.94, "poppy");
      target("guide-0", -1.2, 0.19, -0.25, 2, 0.22, 1.4);
      target("guide-1", 2.5, 0.97, -1.9, 1, 1, 0.95);
      target("guide-2", -2.14, 0.69, -2.78, 2, 0.6, 0.54);
    } else if (toddler) {
      lowShelf(-1.94, 2.42, 0.62);
      lowShelf(0.69, 2.26, 0.62);
      frame(-2.2, 1.36, -3.13, 0.72, 0.81, "fern");
      frame(0.46, 1.35, -3.13, 0.68, 0.77, "poppy");
      plant(1.48, 0.62, -2.8, 0.72);
      books(-3, 0.114, -2.72, 9);
      tray(-1.94, 0.62, -2.78, 0.79, 0.38);
      for (const s of [-1, 1])
        cyl(-1.94 + s * 0.185, 0.71, -2.78, 0.14, 0.08, 0.13, "#b97542");
      for (let i = 0; i < 5; i++)
        oval(
          -2.12 + 0.071 * Math.sin(i * 1.25),
          0.774,
          -2.78 + 0.07 * Math.cos(i * 1.25),
          0.039,
          0.039,
          0.039,
          "#f1cc7d",
        );
      target("transferring", -1.94, 0.83, -2.78, 0.78, 0.28, 0.4);
      board(0.45, 0.149, -2.77, 0.91, 0.06, 0.36);
      for (let i = 0; i < 3; i++) {
        const x = 0.16 + i * 0.29;
        if (i === 1) box(x, 0.2, -2.77, 0.19, 0.045, 0.19, "#538d89");
        else
          cyl(
            x,
            0.2,
            -2.77,
            0.113,
            0.113,
            0.045,
            i ? "#dfad4c" : "#ca6e59",
            undefined,
            i ? 3 : 32,
          );
        oval(x, 0.248, -2.77, 0.023, 0.026, 0.023, edge);
      }
      target("shape-puzzle", 0.45, 0.29, -2.77, 0.91, 0.25, 0.36);
      target("pouring", 0.941, 0.78, -2.79, 0.62, 0.32, 0.38);
      board(2.82, 0.81, -3.09, 1.22, 1.45, 0.05);
      box(2.82, 0.81, -3.05, 1.12, 1.35, 0.04, "#cadbd7");
      rug(-2.31, -0.42, 2.29, 1.77, "#d6a467");
      for (const x of [-2.87, -1.99])
        box(x, 0.105, -0.62, 0.65, 0.16, 0.57, "#e5cfab", cloth, 0.075);
      station(1.59, -0.76, 1.36, 0.86, 0.48);
      notebook(-2.5, 0.03, 0.1);
      box(1.59, 0.49, -0.76, 0.81, 0.014, 0.47, "#bbd4c6", cloth);
      cyl(1.52, 0.51, -0.76, 0.154, 0.133, 0.029, cream);
      cyl(1.84, 0.566, -0.86, 0.054, 0.047, 0.14, "#d88958");
      board(1.28, 0.506, -0.75, 0.024, 0.014, 0.2);
      oval(1.28, 0.515, -0.86, 0.027, 0.009, 0.038, edge);
      target("table-setting", 1.58, 0.67, -0.76, 0.84, 0.29, 0.45);
      table(-2.753, 1.619);
    } else if (age === "12-18y") {
      panel(
        -0.02,
        1.98,
        -3.12,
        2.68,
        1.15,
        "Soil science",
        "SAND    /    SILT    /    CLAY",
      );
      station(2, 1.65, 1.48, 1, 0.92);
      station(-0.07, -1.78, 2.87, 1.19, 0.97, "#53635b");
      for (const side of [-1, 1])
        board(-0.07 + side * 1, 0.46, -1.8, 0.68, 0.89, 1, "#b78657");
      for (const x of [-1.07, -0.76, -0.45, 0.65, 0.95]) {
        cyl(x, 1.17, -1.76, 0.121, 0.121, 0.4, "#c7ddda");
        let y = 0.97;
        for (const [h, color] of [
          [0.095 + rand() * 0.05, "#d6a667"],
          [0.072, "#a16a42"],
          [0.052, "#754933"],
        ] as const) {
          cyl(x, y + h / 2, -1.76, 0.123, 0.123, h, color);
          y += h;
        }
        cyl(x, 1.379, -1.76, 0.13, 0.13, 0.045, "#405e55");
      }
      notebook(0.1, 0.97, -1.61);
      target("science-lab", -0.03, 1.02, -1.78, 2.7, 0.73, 1.17);
      station(-2.54, -2.17, 1.6, 0.89, 0.94);
      for (let i = 0; i < 4; i++)
        board(
          -2.55,
          0.97 + i * 0.063,
          -2.2,
          1.03,
          0.06,
          0.34,
          i % 2 ? edge : birch,
        );
      board(-2.54, 1.84, -3.1, 1.46, 1.05, 0.055, "#ae784b");
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 4; j++)
          cyl(
            -3.11 + i * 0.19,
            1.52 + j * 0.2,
            -3.06,
            0.02,
            0.02,
            0.026,
            "#71492c",
            undefined,
            10,
          ).rotation.x = Math.PI / 2;
      for (const x of [2.26, 3.04]) {
        station(x, -1.73, 0.72, 2.13, 0.69);
        box(x, 0.71, -1.73, 0.65, 0.04, 2.04, "#65442c");
        for (let j = 0; j < 4; j++)
          plant(x, 0.72, -2.44 + j * 0.47, 0.49 + rand() * 0.42);
      }
      station(-1.69, 1.13, 2.35, 0.99, 0.82);
      for (const x of [-2.31, -1.12]) {
        chair(x, 1.88, 1);
        chair(x, 0.38, -1);
        notebook(x, 0.82, 1.13);
      }
      block(1.48, -1.14, 0.7, 0.36);
      for (const x of [1.31, 1.66]) {
        cyl(x, 0.42, -1.14, 0.16, 0.15, 0.84, "#39655e");
        for (const y of [0.09, 0.69, 0.84])
          cyl(x, y, -1.14, 0.17, 0.17, 0.034, "#25463f");
      }
      target("rainwater", 1.48, 0.66, -1.14, 0.66, 0.75, 0.46);
      board(-1.72, 0.86, 1.12, 0.65, 0.08, 0.42, "#b8814d");
      for (let i = 0; i < 6; i++) {
        const x = -1.92 + (i % 3) * 0.19,
          z = 1.03 + Math.floor(i / 3) * 0.18;
        mesh(
          new T.SphereGeometry(0.073, 16, 12),
          surface(i % 2 ? "#b84229" : "#91a449"),
          x,
          0.971,
          z,
        );
        cyl(x, 1.05, z, 0.006, 0.007, 0.036, "#603620");
        mesh(
          new T.SphereGeometry(0.018, 10, 6),
          surface("#44582d"),
          x + 0.02,
          1.052,
          z,
        ).scale.set(1.5, 0.25, 0.66);
      }
      target("market", -1.56, 1.06, 1.12, 0.87, 0.42, 0.48);
      target("guide-0", 2.6, 1.45, -1.7, 1.4, 0.69, 2);
      target("guide-1", -2.5, 1.58, -2.29, 1.49, 0.73, 0.92);
      target("guide-2", -1.12, 0.94, 1.13, 2.34, 0.4, 1);
    } else {
      station(-2.44, 2.1, 1.48, 1, 0.8);
      const lower = age === "6-9y";
      shelf(-2.1, -2.81, 2.39);
      shelf(2.04, -2.81, 2.31);
      for (const y of [0.147, 0.56]) {
        books(1.01, y, -2.71, 23);
        if (!lower) books(-3.15, y, -2.71, 23);
      }
      if (lower) {
        model("cards-counters", -2.59, 0.342, -2.71, 0.89, 0.38, true);
        model("stamp-game", -1.56, 0.35, -2.71, 0.86, 0.39, true);
        rug(-1.8, -0.52, 2.71, 1.97, "#afc1be");
        model("world-puzzle-map", -1.8, 0.055, -0.52, 1.52, 0.76);
        panel(
          0,
          1.86,
          -3.12,
          2.45,
          0.97,
          "Our changing Earth",
          "OBSERVE    ·    ASK    ·    EXPLORE",
        );
        model("constructive-triangles", -2.11, 1.31, -2.8, 1.04, 0.63, true);
      } else {
        panel(
          0,
          2.1,
          -3.12,
          2.69,
          1.21,
          "Field journal",
          "QUESTION    /    EVIDENCE    /    IDEAS",
        );
        for (const y of [1.01, 1.423]) {
          board(-2.1, y, -2.81, 2.39, 0.045, 0.46);
          books(-3.14, y + 0.023, -2.73, 26);
        }
        for (const x of [-3.27, -0.93])
          board(x, 1.405, -2.81, 0.045, 0.87, 0.45);
        station(-2.44, -0.48, 1.51, 1.05, 0.8);
        chair(-2.43, 0.31, 1);
        model("constructive-triangles", -2.44, 0.824, -0.48, 0.98, 0.62);
        model("world-puzzle-map", 2.16, 1.84, -3.1, 1.57, 0.79, true, false);
      }
      model("checkerboard", 0, 0.66, -3.024, 1.71, 0.83, true);
      station(1.38, -0.58, 2.3, 1.13, 0.78);
      for (const x of [0.78, 1.98]) {
        chair(x, 0.26, 1);
        chair(x, -1.38, -1);
      }
      notebook(0.82, 0.78, -0.56);
      model("fraction-insets", 1.86, 0.804, -0.58, 0.98, 0.61);
      plant(2.83, 0.993, -2.81, 0.85);
      books(1.15, 0.993, -2.74, 9);
      target(
        "guide-0",
        lower ? 0.73 : -2.1,
        lower ? 1.13 : 1.98,
        lower ? -0.56 : -2.65,
        0.63,
        0.36,
        0.45,
      );
      target(
        "guide-1",
        lower ? -2.25 : 1.03,
        lower ? 0.84 : 1.2,
        lower ? -2.59 : -0.64,
        0.76,
        0.32,
        0.39,
      );
      target("guide-2", 2.22, lower ? 1.48 : 2.43, -2.61, 0.94, 0.46, 0.38);
    }
  }
  // Details on the return walls keep free exploration inside a complete room.
  for (let i = 0; i < 4; i++) {
    const z = -2.35 + i * 0.346;
    board(4.086, 1.28, z, 0.096, 0.112, 0.343, edge);
    cyl(3.975, 1.28, z, 0.027, 0.027, 0.168, birch, wood).rotation.z =
      Math.PI / 2;
    if (i === 1 || i === 3) {
      const bag = box(
        3.966,
        0.969,
        z,
        0.12,
        0.43,
        0.292,
        i === 1 ? "#c58947" : "#678e89",
        cloth,
        0.042,
      );
      bag.rotation.x = 0.046;
      mesh(
        new T.TorusGeometry(0.088, 0.012, 8, 18),
        surface(edge),
        3.939,
        1.209,
        z,
      ).rotation.y = Math.PI / 2;
    }
  }
  board(4.073, 0.458, -1.78, 0.231, 0.916, 1.617);
  board(3.767, 0.481, -1.78, 0.45, 0.06, 1.617);
  for (const z of [-2.5, -1.06]) board(3.76, 0.228, z, 0.39, 0.45, 0.05);
  block(3.836, -1.78, 0.522, 1.627);
  for (const x of [-2.34, 2.42]) {
    board(x, 1.135, 4.732, 1.212, 2.27, 0.064, "#ad7e50");
    for (const y of [0.581, 1.649])
      board(x, y, 4.681, 1.024, 0.94, 0.06, "#c49561");
    for (const s of [-1, 1])
      board(x + s * 0.626, 1.15, 4.704, 0.104, 2.3, 0.12, cream);
    board(x, 2.3, 4.704, 1.351, 0.084, 0.122, cream);
    oval(x + 0.436, 1.016, 4.586, 0.046, 0.046, 0.046, "#9a8048");
  }
  for (const x of [-1.565, 1.59]) {
    cyl(x, 3.214, -0.4, 0.009, 0.009, 0.6, "#826c54");
    cyl(x, 2.846, -0.4, 0.117, 0.322, 0.24, "#edd3a1", cloth);
    cyl(x, 2.724, -0.4, 0.304, 0.304, 0.007, "#fff7dd");
  }

  // Batch the stationary geometry by material to keep the room affordable on tablets.
  staticMesh.updateMatrixWorld(true);
  const batches = new Map<string, T.Mesh[]>();
  for (const item of staticMesh.children) {
    const m = item as T.Mesh<T.BufferGeometry, T.Material>;
    // Bake tint into vertices so every wood shade can share one draw call.
    const material = m.material;
    // Separate distant parts of the room so a close-up can cull whole shelves.
    const sector =
      Math.floor(m.position.x / 3) + "," + Math.floor(m.position.z / 3);
    const id =
      (material instanceof T.MeshStandardMaterial
        ? "standard:" + (material.map?.uuid ?? "solid")
        : material.uuid) +
      String(m.castShadow) +
      String(m.receiveShadow) +
      sector;
    if (!batches.has(id)) batches.set(id, []);
    batches.get(id)!.push(m);
  }
  for (const batch of batches.values()) {
    const geometries = batch.map((m) => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
      if (m.material instanceof T.MeshStandardMaterial) {
        const color = new Float32Array(g.attributes.position.count * 3);
        for (let i = 0; i < color.length; i += 3)
          m.material.color.toArray(color, i);
        g.setAttribute("color", new T.BufferAttribute(color, 3));
      }
      g.applyMatrix4(m.matrixWorld);
      return g;
    });
    const combined = mergeGeometries(geometries);
    const material = batch[0].material;
    const object = new T.Mesh(
      combined,
      material instanceof T.MeshStandardMaterial
        ? new T.MeshLambertMaterial({
            map: material.map,
            vertexColors: true,
          })
        : material,
    );
    object.matrixAutoUpdate = false;
    object.castShadow = batch[0].castShadow;
    object.receiveShadow = batch[0].receiveShadow;
    scene.add(object);
    for (const geo of geometries) geo.dispose();
    for (const child of batch) child.geometry.dispose();
  }
  scene.remove(staticMesh);
  scene.background = new T.Color("#eee6d0");
  const sky = new T.HemisphereLight("#f4faff", "#f8d3bb", 1.95);
  const sun = new T.DirectionalLight("#fff1da", 2.03);
  sun.position.set(-7, 5.1, 3.5);
  sun.target.position.set(0.1, 0.45, -0.96);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    top: 5,
    bottom: -5,
    left: -5.5,
    right: 5.5,
    near: 1,
    far: 16,
  });
  sun.shadow.normalBias = 0.002;
  sun.shadow.bias = -0.00015;
  sun.shadow.radius = 3;
  const bounce = new T.DirectionalLight("#fff5e7", 0.59);
  bounce.position.set(1, 3, 4);
  scene.add(sky, sun, sun.target, bounce);
  return { cubes, baseRing, obstacles, hits, wood, cloth };
}
