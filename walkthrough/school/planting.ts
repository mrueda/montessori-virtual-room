import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Space, Finishes } from "../architecture";
import { paint, randomSequence } from "../textures";
import {
  harvested,
  startPlot,
  type Plot,
} from "../../src/activities/garden/model";
import { crops } from "../../src/content/en/garden";

const x = 5.2,
  z = -13.25,
  soil = 0.392,
  row = 0.025;
const spacing = 0.385;

// Keep the entire working row in the part of the view left clear by the
// side panel (landscape) or bottom sheet (portrait), including on rotation.
export function plantingView(w: number, h: number) {
  const portrait = w <= h;
  const panel = portrait
    ? 0
    : w <= 730
      ? Math.min(360, 0.52 * w) + 6
      : Math.min(360, 0.43 * w) + 14;
  const focal = h / (2 * Math.tan(T.MathUtils.degToRad(w < h ? 32 : 27)));
  const scale = Math.min((w - panel) / 1.62, (h * (portrait ? 0.44 : 1)) / 1.3);
  const distance = focal / scale;
  const angle = 0.76;
  const pitch = angle + (portrait ? Math.atan((0.258 * h) / focal) : 0);
  const eye = new T.Vector3(
    x + panel / (2 * scale),
    soil + 0.05 + distance * Math.sin(angle),
    z + distance * Math.cos(angle),
  );
  return {
    eye,
    target: eye
      .clone()
      .add(new T.Vector3(0, -Math.sin(pitch), -Math.cos(pitch))),
  };
}

function earth() {
  return paint(1024, 448, (c) => {
    const rand = randomSequence(742);
    c.fillStyle = "#674532";
    c.fillRect(0, 0, 1024, 448);
    // Clods, flecks of grit and fragments of bark at three different scales.
    for (let i = 0; i < 32000; i++) {
      const u = rand() * 1024,
        v = rand() * 448;
      const r = rand() ** 5 * (i < 720 ? 16 : 4) + 0.48;
      const h = r * (0.28 + rand() * 0.45);
      c.fillStyle = i < 720 ? "#2d160e29" : "#1c0c07a8";
      c.fillRect(u - r, v - h * 0.35, 2 * r, 1.8 * h);
      c.fillStyle = [
        "#845239a3",
        "#b27a4d77",
        "#351d128d",
        "#5030209d",
        "#805a46be",
      ][i % 5];
      c.fillRect(u - r, v - h, r * 2, h * 1.72);
      if (i % 8 === 0) {
        c.fillStyle = i % 56 === 0 ? "#fae3b29c" : "#dba47060";
        c.fillRect(u - r, v - h, r, 0.8);
      }
    }
    for (let i = 0; i < 2300; i++) {
      c.fillStyle = i % 2 ? "#1d0f0b65" : "#ca976154";
      c.beginPath();
      c.ellipse(
        rand() * 1024,
        rand() * 448,
        0.5 + rand() * 1.5,
        1.2 + rand() * 5.6,
        rand() * 3,
        0,
        2 * Math.PI,
      );
      c.fill();
    }
    const edge = c.createLinearGradient(0, 0, 0, 448);
    edge.addColorStop(0, "#170d09a6");
    edge.addColorStop(0.087, "#170d0900");
    edge.addColorStop(0.93, "#170d0900");
    edge.addColorStop(1, "#170d09a6");
    c.fillStyle = edge;
    c.fillRect(0, 0, 1024, 448);
  });
}

function bladeTexture() {
  return paint(128, 256, (c) => {
    const rand = randomSequence(67);
    const fold = c.createLinearGradient(0, 0, 128, 0);
    [
      "#adc071",
      "#d4e4b9",
      "#dfe588",
      "#ffffd6",
      "#d9e480",
      "#cfdea9",
      "#aacb80",
    ].forEach((col, i) =>
      fold.addColorStop([0, 0.33, 0.46, 0.5, 0.55, 0.69, 1][i], col),
    );
    c.fillStyle = fold;
    c.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 1900; i++) {
      c.fillStyle = i % 2 ? "#4a521916" : "#ffe6b71c";
      c.fillRect(rand() * 128, rand() * 256, 2, 2);
    }
    for (let j = 0; j < 9; j++) {
      for (const d of [-1, 1]) {
        const end = 64 + d * (54 + rand() * 8),
          y = 27 + j * 23 + rand() * 8;
        c.strokeStyle = "#fffec28c";
        c.lineWidth = 0.9 + rand() * 1.15;
        c.beginPath();
        c.moveTo(64, y);
        c.bezierCurveTo(64 + d * 33, y - 32, end, y - 25, end, y - 44);
        c.stroke();
      }
    }
    c.fillStyle = "#f2f6cb";
    c.beginPath();
    c.moveTo(59, 256);
    c.lineTo(64, 10);
    c.lineTo(69, 256);
    c.fill();
  });
}

// Broad cupped leaves with wavy edges for lettuce. Radish foliage has
// separate lobes on a long petiole. All the blades share a single draw.
function rosette(kind: "lettuce" | "radish" | "shoot" | "leaves") {
  const lettuce = kind === "lettuce" || kind === "leaves",
    sprout = kind === "shoot";
  const count = sprout ? 2 : kind === "leaves" ? 5 : lettuce ? 17 : 9;
  const rand = randomSequence(lettuce ? 210 : 137);
  const blades: T.BufferGeometry[] = [];
  for (let n = 0; n < count; n++) {
    const blade = new T.PlaneGeometry(1, 1, 8, 16);
    const pos = blade.attributes.position;
    const cols: number[] = [];
    const outer = 1 - n / count;
    const tint = new T.Color(lettuce ? "#c3d95a" : "#84b642").lerp(
      new T.Color(lettuce ? "#518e31" : "#337637"),
      outer,
    );
    const angle =
      (lettuce ? 0.05 : 0.18) + outer * (lettuce ? 1.38 : 1.04) + rand() * 0.16;
    const length = sprout
      ? 0.105
      : (lettuce ? 0.22 : 0.205) *
        (0.78 + rand() * 0.26) *
        (0.76 + 0.32 * outer);
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) * 2,
        v = pos.getY(i) + 0.5;
      const lip = Math.sin(v * 28 + u * 5 + n) + Math.cos(v * 17 - u * 9 + n);
      const curl = lettuce
        ? 0.065 * lip + 0.13 * Math.cos(v * 49 + u * 11)
        : 0.09 * lip;
      const midrib = Math.sqrt(Math.sin(v * 3.13));
      const lobe = lettuce ? 1 : 1 - 0.56 * (1 - v) * Math.sin(17 * v) ** 2;
      const width =
        (sprout ? 0.04 : lettuce ? 0.102 : 0.056) *
        midrib *
        (0.15 + v * 1.12) *
        (1 + curl) *
        lobe;
      const fold =
        length * (u * u * 0.14 + (lettuce ? 0.045 : 0.025) * lip) * v;
      const bend = angle * (lettuce ? v ** 0.63 : 0.46 + v * 0.54);
      const reach = length * v * Math.sin(bend);
      const height = length * v * (1 - 0.79 * (bend / 1.67) ** 2);
      pos.setXYZ(
        i,
        u * width,
        height + fold * Math.sin(bend),
        reach - fold * Math.cos(bend),
      );
      const light = tint
        .clone()
        .multiplyScalar((0.53 + 0.66 * v) * (1 + curl * 0.38));
      if (!lettuce && v < 0.35)
        light.lerp(new T.Color("#deed9d"), 1 - v / 0.35);
      cols.push(...light.toArray());
    }
    blade.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    blade.computeVertexNormals();
    blade.rotateY(sprout ? n * Math.PI : n * 2.4 + rand() * 0.5);
    blades.push(blade);
  }
  return mergeGeometries(blades);
}

function radish() {
  const profile = [
    [0, -0.153],
    [0.004, -0.146],
    [0.006, -0.104],
    [0.014, -0.079],
    [0.043, -0.063],
    [0.067, -0.039],
    [0.078, -0.009],
    [0.074, 0.023],
    [0.058, 0.044],
    [0.027, 0.058],
    [0.012, 0.055],
    [0, 0.054],
  ];
  const bulb = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    24,
  );
  const pos = bulb.attributes.position;
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      u = pos.getX(i);
    const red = new T.Color("#e71644").lerp(
      new T.Color("#ff6080"),
      Math.max(0, y * 10),
    );
    const pale = T.MathUtils.smoothstep(
      -y + Math.sin(u * 180) * 0.005,
      0.046,
      0.09,
    );
    red.lerp(new T.Color("#fff3cd"), pale);
    colors.push(...red.toArray());
    pos.setX(i, u + 0.012 * Math.sin(28 * y) * pale);
  }
  bulb.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  bulb.computeVertexNormals();
  return bulb;
}

function nameplate(crop: Plot["crop"]) {
  return paint(512, 120, (c) => {
    c.fillStyle = "#f1dfbb";
    c.fillRect(0, 0, 512, 120);
    c.strokeStyle = "#cfb27a";
    c.lineWidth = 3;
    c.strokeRect(7, 7, 498, 106);
    c.fillStyle = "#294a32";
    c.textAlign = "center";
    c.font = "bold 60px Georgia, serif";
    c.fillText(crops[crop].title, 256, 80, 463);
  });
}

function rowLabels({ box, mesh, surface, scene }: Space, { wood }: Finishes) {
  const sign = new T.Group();
  sign.position.set(x, soil + 0.159, z - 0.377);
  scene.add(sign);
  box(0, -0.103, 0, 0.032, 0.222, 0.018, "#c09354", wood, 0.004, sign);
  const board = new T.Group();
  sign.add(board);
  board.rotation.x = -0.59;
  box(0, 0, 0, 0.524, 0.135, 0.021, "#c19459", wood, 0.006, board);
  return (["radish", "lettuce"] as const).map((crop) =>
    mesh(
      new T.PlaneGeometry(0.51, 0.12),
      surface("#ffffff", nameplate(crop)),
      0,
      0,
      0.011,
      board,
    ),
  );
}

function harvestBox({ scene, mesh, shadeMat }: Space, { wood }: Finishes) {
  const basket = new T.Group();
  scene.add(basket);
  basket.position.set(x, soil, z + row);
  // Slats and corner braces share a single geometry and wood texture.
  const slats: T.BufferGeometry[] = [];
  function board(
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
  ) {
    slats.push(new T.BoxGeometry(w, h, d).translate(u, y, v));
  }
  board(0, 0.015, 0, 0.91, 0.03, 0.484);
  for (const d of [-1, 1]) {
    for (const y of [0.054, 0.112]) {
      board(0, y, d * 0.247, 0.93, 0.046, 0.015);
      board(d * 0.454, y, 0, 0.02, 0.046, 0.49);
    }
    for (const e of [-1, 1])
      board(d * 0.434, 0.081, e * 0.22, 0.032, 0.151, 0.032);
    for (const v of [-0.167, 0.167])
      board(d * 0.454, 0.158, v, 0.02, 0.052, 0.154);
    board(d * 0.454, 0.201, 0, 0.02, 0.035, 0.49);
  }
  mesh(
    mergeGeometries(slats),
    new T.MeshLambertMaterial({ color: "#c38c4b", map: wood }),
    0,
    0,
    0,
    basket,
  );
  const shade = mesh(
    new T.PlaneGeometry(1.6, 0.94),
    shadeMat,
    0,
    0.003,
    0,
    basket,
  );
  shade.rotation.x = -Math.PI / 2;
  shade.castShadow = false;
  return basket;
}

export function planting(space: Space, finishes: Finishes) {
  const { scene, mesh, box, surface, target, shadeMat } = space;
  target("planting", x, 0.62, z, 2.77, 0.67, 1.3);
  box(
    x,
    soil - 0.027,
    z,
    2.65,
    0.054,
    1.12,
    "#ffffff",
    finishes.texture(earth),
  );
  const labels = rowLabels(space, finishes);
  const greens = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    map: finishes.texture(bladeTexture),
  });
  const shapes = {
    radish: rosette("radish"),
    lettuce: rosette("lettuce"),
    shoot: rosette("shoot"),
    leaves: rosette("leaves"),
  };
  const basket = harvestBox(space, finishes);
  const furrow = mesh(
    new T.PlaneGeometry(1.46, 0.174),
    shadeMat,
    x,
    soil + 0.001,
    z + row,
    scene,
  );
  furrow.castShadow = false;
  furrow.rotation.x = -Math.PI / 2;
  const sphere = new T.SphereGeometry(1, 16, 12);
  const bulb = radish();
  const red = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
  });
  const pots = new T.Group();
  scene.add(pots);
  pots.position.set(x, soil, z + row);
  box(0, 0.015, 0, 1.09, 0.03, 0.308, "#355148", undefined, 0.015, pots);
  const potGeometry = new T.LatheGeometry(
    [
      [0, 0],
      [0.083, 0],
      [0.099, 0.089],
      [0.11, 0.092],
      [0.11, 0.125],
      [0.095, 0.125],
      [0.095, 0.106],
      [0, 0.106],
    ].map(([u, v]) => new T.Vector2(u, v)),
    20,
  );
  const compost = new T.MeshLambertMaterial({ map: finishes.texture(earth) });
  const items = Array.from({ length: 3 }, (_, i) => {
    const u = (i - 1) * spacing;
    const px = x + u;
    const hollow = mesh(
      sphere,
      surface("#301a0e"),
      px,
      soil + 0.001,
      z + row,
      scene,
    );
    const seed = mesh(
      sphere,
      surface("#ecc080"),
      px,
      soil + 0.016,
      z + row,
      scene,
    );
    seed.scale.set(0.026, 0.019, 0.02);
    seed.rotation.y = i * 1.51;
    const root = mesh(bulb, red, px, soil, z + row, scene);
    const radishLeaves = mesh(shapes.radish, greens, 0, 0.052, 0, root);
    const plant = mesh(shapes.lettuce, greens, px, soil, z + row, scene);
    const shoot = mesh(shapes.shoot, greens, px, soil, z + row, scene);
    mesh(potGeometry, surface("#d36c42"), u, 0.025, 0, pots);
    const plug = mesh(sphere, compost, u, 0.14, 0, pots);
    plug.scale.set(0.095, 0.012, 0.095);
    const shade = mesh(
      new T.PlaneGeometry(1, 1),
      shadeMat,
      px,
      soil + 0.003,
      z + row,
      scene,
    );
    shade.rotation.x = -Math.PI / 2;
    shade.castShadow = false;
    const water = mesh(
      new T.PlaneGeometry(0.78, 0.68),
      shadeMat,
      px,
      soil + 0.002,
      z + row,
      scene,
    );
    water.rotation.x = -Math.PI / 2;
    water.castShadow = false;
    const loose = mesh(
      shapes.leaves,
      greens,
      (i - 1) * 0.243,
      0.056,
      0.104,
      basket,
    );
    loose.rotation.set(-1.04, i * 1.3, 0.12);
    return {
      seed,
      plant,
      hollow,
      root,
      radishLeaves,
      shade,
      shoot,
      water,
      loose,
    };
  });
  function show(p: Plot) {
    const picked = harvested(p),
      lettuce = p.crop === "lettuce";
    const pot = lettuce && p.stage < 4;
    const mature = p.stage >= (lettuce ? 6 : 5);
    basket.visible = picked;
    basket.position.z = z + (lettuce ? 0.285 : row);
    pots.visible = pot;
    compost.color.set(p.stage >= 2 ? "#573e37" : "#e7d3b9");
    labels[0].visible = !lettuce;
    labels[1].visible = lettuce;
    furrow.visible = !lettuce && (p.stage === 1 || p.stage === 2);
    for (const [
      i,
      { seed, plant, hollow, root, radishLeaves, shade, shoot, water, loose },
    ] of items.entries()) {
      const planted = p.spots.includes(i);
      seed.visible = pot ? p.stage === 1 : !lettuce && planted && p.stage < 3;
      seed.position.y = soil + (pot ? 0.168 : 0.017);
      hollow.visible = !pot && (!planted || seed.visible) && p.stage > 0;
      hollow.scale.setScalar(lettuce ? 0.091 : 0.056);
      hollow.scale.y = 0.006;
      root.visible = !lettuce && mature;
      const px = x + (i - 1) * spacing;
      const variance = [0.88, 1, 0.95][i];
      root.position.set(
        picked ? x + (i - 1) * 0.259 : px,
        soil + (picked ? 0.108 : -0.022),
        z + (picked ? 0.075 : row),
      );
      root.rotation.x = picked ? -1.21 : 0;
      root.rotation.z = picked ? 0.075 * (1 - i) : 0.058 * (1 - i);
      root.scale.setScalar(variance);
      radishLeaves.rotation.y = i * 1.95;
      plant.visible = lettuce && (pot ? p.stage >= 3 : planted);
      plant.position.y = soil + (pot ? 0.15 : 0);
      plant.position.z = z + (picked ? -0.114 : row);
      plant.rotation.y = i * 1.69;
      plant.scale.setScalar(
        (picked ? 0.51 : mature ? 1 : p.stage === 3 ? 0.39 : 0.54) * variance,
      );
      shoot.visible = lettuce ? p.stage === 2 : p.stage === 4;
      shoot.position.y = soil + (pot ? 0.15 : 0);
      shoot.rotation.y = 1.86 + i * 0.73;
      water.visible = lettuce ? mature : p.stage >= 4;
      shade.visible =
        !pot &&
        (root.visible || plant.visible || shoot.visible || seed.visible);
      shade.scale.setScalar(
        mature ? 0.45 : plant.visible ? 0.295 : shoot.visible ? 0.17 : 0.115,
      );
      shade.position.set(
        root.visible ? root.position.x : px,
        soil + (root.visible && picked ? 0.033 : 0.003),
        z + (root.visible ? root.position.z - z : plant.position.z - z),
      );
      loose.visible = lettuce;
    }
  }
  show({ ...startPlot("lettuce"), spots: [0, 1, 2], stage: 6 });
  return show;
}
