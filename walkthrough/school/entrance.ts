import * as T from "three";
import type { Space, Finishes } from "../architecture";
import { housePlants } from "../interior/plant";
import { paint, plaster, randomSequence } from "../textures";
import { flowers } from "./garden";
import { bark, lawnTexture, limestone, terracotta } from "./gardenTextures";
import { foliage } from "./orchard";
import { hallWindow } from "./facade";
import { reflectedTrees, roofTiles, upperWing } from "./upperWing";

const cream = "#fff1d7",
  pine = "#3e655a",
  oak = "#975b32";
const sides = [-1, 1];

function schoolName() {
  return paint(1536, 288, (c) => {
    c.fillStyle = "#24493f";
    c.fillRect(0, 0, 1536, 288);
    c.strokeStyle = "#e7c68b";
    c.lineWidth = 5;
    c.strokeRect(17, 17, 1502, 254);
    c.textAlign = "center";
    c.font = "218px Georgia, 'Times New Roman', serif";
    c.fillStyle = "#fff3d4";
    c.fillText("Montessori", 768, 215, 1120);
    for (const s of sides) {
      c.save();
      c.translate(768 + 553 * s, 180);
      c.scale(s, 1);
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(68, 0, 120, -64);
      c.stroke();
      c.fillStyle = "#e7c68b";
      for (let j = 0; j < 5; j++) {
        c.beginPath();
        c.ellipse(
          32 + j * 23,
          -6 - j * j * 3 + (j % 2 ? 13 : -16),
          24,
          9,
          j % 2 ? -0.23 : -1.08,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
      c.restore();
    }
  });
}

function windowGlass() {
  return paint(384, 384, (c) => {
    const tint = c.createLinearGradient(0, 0, 0, 384);
    tint.addColorStop(0, "#293c3d");
    tint.addColorStop(0.4, "#628282");
    tint.addColorStop(0.9, "#344b45");
    tint.addColorStop(1, "#243932");
    c.fillStyle = tint;
    c.fillRect(0, 0, 384, 384);
    const rand = randomSequence(314);
    for (let i = 0; i < 320; i++) {
      const x = rand() * 384,
        y = 150 + rand() * 200 - 84 * Math.sin(x / 54);
      c.fillStyle = rand() < 0.5 ? "#1e453734" : "#89a96c25";
      c.beginPath();
      c.ellipse(x, y, 8, 19, rand() * 3, 0, 6.29);
      c.fill();
    }
    for (const s of sides) {
      c.save();
      c.translate(s < 0 ? 384 : 0, 0);
      c.scale(s, 1);
      for (let i = 0; i < 6; i++) {
        c.fillStyle = i % 2 ? "#fbe4c05e" : "#d4cda139";
        c.beginPath();
        c.moveTo(i * 16, 0);
        c.quadraticCurveTo(i * 4, 260, i * 10, 384);
        c.lineTo((i + 1) * 10, 384);
        c.quadraticCurveTo((i + 1) * 4, 260, (i + 1) * 16, 0);
        c.fill();
      }
      c.restore();
    }
  });
}

function lanternGlow() {
  return paint(96, 96, (c) => {
    const glow = c.createRadialGradient(48, 48, 4, 48, 48, 48);
    glow.addColorStop(0, "#fff4c9da");
    glow.addColorStop(0.51, "#ffcf6e52");
    glow.addColorStop(1, "#ffaa2b00");
    c.fillStyle = glow;
    c.fillRect(0, 0, 96, 96);
  });
}

function wings(space: Space, finishes: Finishes) {
  const { box, mesh, surface } = space;
  const { wood, texture } = finishes;
  const stone = texture(limestone);
  for (const s of sides) {
    const x = s * 10.1;
    box(x, 1.77, 8.39, 14.8, 3.64, 0.31, cream, texture(plaster));
    box(x, 0.19, 8.52, 14.8, 0.46, 0.18, "#dbc3a2", stone);
    box(x, 0.433, 8.57, 14.8, 0.054, 0.21, "#ede0c9", stone);
    box(x, 3.35, 8.7, 14.8, 0.26, 0.56, "#865336", wood);
    for (let i = 0; i < 26; i++) {
      box(
        s * (2.94 + 0.571 * i),
        3.29,
        8.76,
        0.126,
        0.18,
        0.81,
        oak,
        wood,
      ).rotation.x = 0.23;
    }
    const roof = box(
      x,
      4.045,
      7.23,
      15.2,
      0.19,
      4.46,
      "#ffffff",
      texture(roofTiles),
    );
    const { uv } = roof.geometry.attributes;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * 10, uv.getY(i) * 3);
    roof.rotation.x = 0.295;
    box(x, 3.306, 9.28, 15.2, 0.145, 0.16, "#7e4127", wood);
    for (let i = 0; i < 80; i++) {
      const shell = new T.CylinderGeometry(
        0.076,
        0.073,
        0.244,
        7,
        1,
        true,
        Math.PI / 2,
        Math.PI,
      );
      mesh(
        shell,
        surface(i % 3 ? "#d47d52" : "#c36940"),
        x - 7.5 + i * 0.19,
        3.466,
        9.37,
      ).rotation.x = Math.PI / 2 + 0.295;
    }
    for (let i = 0; i < 4; i++) {
      const mid = s * (4.67 + i * 3.59);
      box(mid, 1.715, 8.53, 2.14, 2.2, 0.05, "#62513f");
      const glass = box(
        mid,
        1.715,
        8.56,
        2,
        2.095,
        0.035,
        i % 2 ? "#fdfaf2" : "#e0e9e9",
        texture(windowGlass),
      );
      if (i % 2) glass.rotation.y = Math.PI;
      for (const edge of sides) {
        box(mid + edge, 1.715, 8.624, 0.104, 2.19, 0.15, pine, wood);
        box(mid, 1.715 + edge * 1.05, 8.624, 2.08, 0.1, 0.15, pine, wood);
        box(mid + edge * 0.5, 1.715, 8.602, 0.036, 2.1, 0.09, pine, wood);
        box(mid, 1.715 + edge * 0.36, 8.602, 2.0, 0.045, 0.09, pine, wood);
        box(
          mid + edge * 1.31,
          1.715,
          8.607,
          0.444,
          2.13,
          0.09,
          "#497565",
          wood,
        );
        for (let l = 0; l < 17; l++) {
          box(
            mid + edge * 1.31,
            0.78 + l * 0.117,
            8.666,
            0.34,
            0.098,
            0.039,
            pine,
            wood,
          ).rotation.x = -0.37;
        }
      }
      box(mid, 1.715, 8.627, 0.074, 2.1, 0.145, pine, wood);
      box(mid, 0.608, 8.646, 2.32, 0.107, 0.38, "#ffebc8", stone);
      box(mid, 2.874, 8.59, 2.27, 0.14, 0.29, "#fff9e6", stone);
    }
  }
}

function portico(space: Space, finishes: Finishes) {
  const { box, cyl, mesh, surface, contact, block } = space;
  const { wood, texture } = finishes;
  const stone = texture(limestone);
  const plant = housePlants(space, finishes);
  // A continuous elliptical arch. Both the front and back mouldings
  // follow the underside, so the porch also reads from inside the hall.
  const curve = (shape: T.Shape, rim: number, reverse = false) => {
    for (let i = 0; i <= 36; i++) {
      const angle = Math.PI * (reverse ? i / 36 : 1 - i / 36);
      shape.lineTo(
        Math.cos(angle) * (2.4 + rim),
        2.16 + Math.sin(angle) * (1.03 + rim),
      );
    }
  };
  const gable = new T.Shape();
  gable.moveTo(-2.93, 2.16);
  curve(gable, 0.034);
  gable.lineTo(2.93, 2.16);
  gable.lineTo(2.93, 3.46);
  gable.lineTo(0, 4.88);
  gable.lineTo(-2.93, 3.46);
  gable.closePath();
  mesh(
    new T.ExtrudeGeometry(gable, { depth: 0.47, bevelEnabled: false }),
    surface(cream, stone),
    0,
    0,
    11.095,
  );
  const infill = new T.Shape();
  infill.moveTo(-2.87, 3.54);
  infill.lineTo(0, 4.902);
  infill.lineTo(2.87, 3.54);
  infill.closePath();
  mesh(
    new T.ExtrudeGeometry(infill, { depth: 0.21, bevelEnabled: false }),
    surface(cream, stone),
    0,
    0,
    8.295,
  );
  box(0, 3.535, 8.51, 5.51, 0.173, 0.16, oak, wood);
  const trim = new T.Shape();
  trim.moveTo(-2.4, 2.16);
  curve(trim, 0);
  curve(trim, 0.178, true);
  trim.closePath();
  mesh(
    new T.ExtrudeGeometry(trim, { depth: 0.56, bevelEnabled: false }),
    surface("#ffe6be", stone),
    0,
    0,
    11.05,
  );
  box(0, 3.262, 11.33, 0.24, 0.25, 0.636, "#fff7e2", stone);
  box(0, 3.74, 11.635, 3.23, 0.647, 0.15, oak, wood, 0.028);
  mesh(
    new T.PlaneGeometry(3.14, 0.59),
    surface("#ffffff", texture(schoolName)),
    0,
    3.74,
    11.712,
  );
  const light = new T.MeshBasicMaterial({ color: "#fff0be" });
  const glow = new T.MeshBasicMaterial({
    map: texture(lanternGlow),
    transparent: true,
    depthWrite: false,
  });
  for (const s of sides) {
    const x = 2.665 * s;
    block(x, 11.33, 0.62, 0.62);
    box(x, 1.06, 11.33, 0.53, 2.16, 0.47, cream, texture(plaster));
    box(x, 0.24, 11.33, 0.62, 0.48, 0.56, "#ead1ae", stone);
    box(x, 0.49, 11.33, 0.675, 0.082, 0.61, "#fff4db", stone);
    box(x, 2.06, 11.33, 0.607, 0.15, 0.56, "#e8c89f", stone);
    box(x, 2.155, 11.33, 0.703, 0.091, 0.65, "#fff4db", stone);
    contact(x, 0.008, 11.33, 1.65, 1.49);
    box(x, 3.15, 9.795, 0.49, 0.59, 2.65, cream, texture(plaster));
    box(x, 2.861, 9.795, 0.532, 0.078, 2.69, oak, wood);
    const angle = -s * Math.atan(0.485);
    box(s * 1.665, 4.066, 10.06, 3.79, 0.179, 3.92, oak, wood).rotation.z =
      angle;
    box(
      s * 1.665,
      4.202,
      10.06,
      3.85,
      0.106,
      4,
      "#d06a38",
      texture(terracotta),
    ).rotation.z = angle;
    for (let i = 0; i < 21; i++) {
      cyl(
        s * 1.665,
        4.252,
        8.154 + i * 0.19,
        0.074,
        0.078,
        3.78,
        i % 2 ? "#c4613e" : "#d47446",
        texture(terracotta),
        10,
      ).rotation.z = Math.PI / 2 + angle;
    }
    for (let i = 0; i < 4; i++) {
      box(
        s * 1.68,
        3.89,
        8.95 + 0.58 * i,
        3.68,
        0.207,
        0.147,
        oak,
        wood,
      ).rotation.z = angle;
    }
    box(s * 2.71, 3.315, 10.05, 0.17, 0.25, 3.84, oak, wood);
    const lx = s * 1.955;
    mesh(new T.PlaneGeometry(0.936, 1.37), glow, lx, 1.94, 8.527).castShadow =
      false;
    box(lx, 2.07, 8.554, 0.097, 0.285, 0.12, "#3e382e");
    box(lx, 2.19, 8.71, 0.045, 0.044, 0.33, "#493c32");
    cyl(lx, 2.155, 8.856, 0.047, 0.18, 0.14, "#554736", undefined, 8);
    mesh(
      new T.CylinderGeometry(0.132, 0.126, 0.316, 8),
      light,
      lx,
      1.93,
      8.856,
    );
    for (const a of sides)
      for (const b of sides)
        box(
          lx + 0.09 * a,
          1.93,
          8.856 + 0.09 * b,
          0.017,
          0.336,
          0.017,
          "#3e382e",
        );
    cyl(lx, 1.754, 8.856, 0.154, 0.073, 0.06, "#534437", undefined, 8);
    plant(lx, 0.006, 9.16, 1.79);
    block(lx, 9.16, 0.5, 0.5);
  }
  cyl(
    0,
    5.032,
    10.06,
    0.124,
    0.124,
    4.08,
    "#ce7041",
    texture(terracotta),
    14,
  ).rotation.x = Math.PI / 2;
}

function paving(space: Space, finishes: Finishes) {
  const { box } = space;
  const lawn = box(
    0,
    -0.17,
    34.25,
    76,
    0.26,
    51.5,
    "#ffffff",
    finishes.texture(lawnTexture),
  );
  const { uv } = lawn.geometry.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * 22, uv.getY(i) * 15);
  lawn.castShadow = false;
  const stone = finishes.texture(limestone);
  const rand = randomSequence(610);
  const shades = ["#ffeac9", "#fceacb", "#ffedcd", "#f2ddbf", "#fce6c6"];
  // Individual stones and narrow mortar joints stay sharp at walking height.
  box(0, -0.068, 10.46, 6.4, 0.124, 3.92, "#ab9072");
  box(0, -0.068, 18.3, 3.12, 0.124, 11.76, "#ab9072");
  for (let row = 0; row < 32; row++) {
    const z = 8.745 + row * 0.49;
    const w = row < 8 ? 0.8 : 0.72;
    const n = row < 8 ? 8 : 4;
    for (let i = 0; i < n; i++) {
      const tile = box(
        (i + 0.5 - n / 2) * w,
        -0.016,
        z,
        w - 0.009,
        0.044,
        0.481,
        shades[Math.floor(rand() * shades.length)],
        stone,
      );
      if (rand() < 0.5) tile.rotation.y = Math.PI;
    }
    if (row >= 8)
      for (const s of sides) {
        box(s * 1.502, -0.014, z, 0.113, 0.044, 0.482, "#c27954", stone);
      }
  }
}

// Two quiet seats under the trees, with slatted seats and inclined backs.
function bench(space: Space, finishes: Finishes, side: number) {
  const { box, block, contact } = space;
  const x = side * 6.2,
    z = 15.22;
  const slat = (
    u: number,
    y: number,
    d: number,
    w: number,
    h: number,
    l: number,
    colour = oak,
  ) => box(x + side * u, y, z + d, w, h, l, colour, finishes.wood, 0.007);
  for (const end of sides) {
    for (const foot of sides)
      slat(foot * 0.224, 0.188, end * 0.858, 0.072, 0.46, 0.085, pine);
    slat(0.028, 0.372, end * 0.858, 0.617, 0.087, 0.084, pine);
    slat(0.258, 0.607, end * 0.858, 0.072, 0.634, 0.085, pine).rotation.z =
      -side * 0.157;
  }
  for (let i = 0; i < 5; i++)
    slat(-0.218 + 0.114 * i, 0.439, 0, 0.104, 0.051, 2.13);
  for (let i = 0; i < 3; i++)
    slat(
      0.193 + i * 0.022,
      0.603 + i * 0.128,
      0,
      0.049,
      0.112,
      2.13,
    ).rotation.z = -side * 0.157;
  contact(x, -0.04, z, 1.66, 3.54);
  block(x, z, 0.648, 2.151);
}

function gardenWall(space: Space, finishes: Finishes) {
  const { box, cyl } = space;
  const stone = finishes.texture(limestone);
  for (const side of sides) {
    const x = side * 1.615;
    space.block(side * 9.15, 23.49, 14.61, 1.01);
    box(
      side * 17.53,
      0.81,
      16.05,
      0.31,
      1.72,
      15.91,
      cream,
      finishes.texture(plaster),
    );
    box(
      side * 17.53,
      1.686,
      16.05,
      0.37,
      0.103,
      15.91,
      "#c57a53",
      finishes.texture(terracotta),
    );
    box(
      side * 9.61,
      0.81,
      24.22,
      16.21,
      1.72,
      0.29,
      cream,
      finishes.texture(plaster),
    );
    box(
      side * 9.61,
      1.686,
      24.22,
      16.21,
      0.103,
      0.38,
      "#c57a53",
      finishes.texture(terracotta),
    );
    box(x, 1, 24.09, 0.484, 2.09, 0.495, "#f9dfbb", stone);
    box(x, 2.086, 24.09, 0.596, 0.116, 0.61, cream, stone);
    box(x, 0.214, 24.09, 0.542, 0.489, 0.548, "#d4b691", stone);
    cyl(x, 2.24, 24.09, 0.099, 0.163, 0.189, pine, undefined, 8);
    space.oval(x, 2.332, 24.09, 0.117, 0.127, 0.117, pine);
    for (let i = 0; i < 10; i++) {
      const height = 1.675 + 0.236 * Math.cos(i * 0.162);
      box(
        side * (0.079 + i * 0.138),
        height * 0.5,
        24.056,
        0.13,
        height,
        0.079,
        pine,
        finishes.wood,
      );
    }
    for (const y of [0.206, 1.423]) {
      box(
        side * 0.701,
        y,
        23.977,
        1.344,
        0.136,
        0.092,
        "#507566",
        finishes.wood,
      );
      for (const pin of [0.114, 1.286]) {
        cyl(
          side * pin,
          y,
          23.925,
          0.025,
          0.025,
          0.028,
          "#c69c58",
          undefined,
          10,
        ).rotation.x = Math.PI / 2;
      }
    }
  }
}

function gardens(space: Space, finishes: Finishes) {
  const { cyl, block, contact } = space;
  const leaves = foliage(space, finishes);
  const petals = flowers(space);
  const rand = randomSequence(991);
  const up = new T.Vector3(0, 1, 0);
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const green = ["#71954b", "#628053", "#829f63", "#769e43"];
  const blooms = ["#fff4c2", "#e89683", "#f7df65", "#bba7f9", "#dab2e6"];
  function stem(a: T.Vector3, b: T.Vector3, r: number, tip: number) {
    const p = a.clone().lerp(b, 0.5),
      dir = b.clone().sub(a);
    const m = cyl(
      p.x,
      p.y,
      p.z,
      tip,
      r,
      dir.length() + tip,
      "#957f67",
      finishes.texture(bark),
      r > 0.1 ? 10 : 6,
    );
    m.quaternion.setFromUnitVectors(up, dir.normalize());
  }
  function bush(center: T.Vector3, r: number, count: number, tint: string) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996,
        u = ((i + 0.5) * 2) / count - 1,
        w = Math.sqrt(1 - u * u);
      const n = v(w * Math.cos(a), u, w * Math.sin(a));
      const pos = center.clone().addScaledVector(n, r * (0.27 + rand() * 0.36));
      leaves.sprig(
        pos,
        n.negate(),
        r * (0.94 + 0.34 * rand()),
        tint,
        0.82 + 0.36 * u + 0.32 * rand(),
      );
    }
  }
  function olive(x: number, z: number, k: number, distant = false) {
    const base = v(x, -0.1, z),
      fork = v(x + 0.14 * k, 1.67 * k, z - 0.15 * k);
    if (Math.abs(x) < 15.7 && z < 24) {
      block(x, z, 0.49 * k, 0.49 * k);
      contact(x, -0.04, z, 3 * k, 3 * k);
    }
    // Keep the trunk continuous around the bend and flare at its roots.
    const trunk = new T.CylinderGeometry(
      0.161 * k,
      0.237 * k,
      1.77 * k,
      distant ? 8 : 14,
      8,
      true,
    );
    const { position, uv } = trunk.attributes;
    for (let i = 0; i < position.count; i++) {
      const u = uv.getY(i),
        bend = Math.sin(u * Math.PI) * (0.17 * Math.sin(z * 1.41 + x));
      const radius =
        1 +
        0.64 * (1 - u) ** 7 +
        0.084 * Math.sin(uv.getX(i) * 8 * Math.PI + u);
      position.setXYZ(
        i,
        position.getX(i) * radius + (0.14 * u - bend) * k,
        position.getY(i),
        position.getZ(i) * radius + (-0.15 * u + bend) * k,
      );
    }
    trunk.computeVertexNormals();
    space.mesh(
      trunk,
      space.surface("#957f67", finishes.texture(bark)),
      x,
      0.885 * k - 0.1,
      z,
    );
    const tint = green[Math.floor(rand() * green.length)];
    const phase = rand() * 6.28;
    if (!distant) {
      for (let j = 0; j < 6; j++) {
        const a = phase + (j * Math.PI) / 3;
        stem(
          base.clone().add(v(0, 0.325 * k, 0)),
          v(x + 0.544 * k * Math.cos(a), -0.063, z + 0.544 * k * Math.sin(a)),
          0.152 * k,
          0.036 * k,
        );
      }
    }
    for (let i = 0; i < (distant ? 4 : 7); i++) {
      const angle = phase + i * 2.39996;
      const dir = v(
        Math.cos(angle),
        0.61 + rand() * 0.82,
        Math.sin(angle),
      ).multiplyScalar(k);
      const elbow = fork.clone().addScaledVector(dir, 0.72);
      const end = elbow
        .clone()
        .addScaledVector(dir, 0.68)
        .add(v(0, 0.61 * k, 0));
      stem(fork, elbow, k * 0.116, k * 0.083);
      stem(elbow, end, k * 0.086, k * 0.028);
      if (!distant) {
        const twig = elbow
          .clone()
          .add(v(-dir.z * 0.56, 0.95 * k, dir.x * 0.56));
        stem(elbow, twig, k * 0.063, k * 0.018);
        bush(twig, 0.93 * k, 13, tint);
      }
      bush(end, k * (distant ? 1.98 : 1.35), distant ? 9 : 21, tint);
    }
    bush(fork.add(v(0, 2.38 * k, 0)), 1.44 * k, distant ? 8 : 16, tint);
  }
  for (const s of sides) {
    // Bougainvillea grows up the outside pier and trails over the arch.
    const clay = finishes.texture(terracotta);
    const pot = v(s * 2.849, 0.332, 11.9);
    cyl(pot.x, 0.172, pot.z, 0.21, 0.141, 0.327, "#ca7147", clay, 24);
    cyl(pot.x, 0.31, pot.z, 0.225, 0.217, 0.067, "#d88158", clay, 24);
    cyl(pot.x, 0.341, pot.z, 0.198, 0.196, 0.012, "#553825", undefined, 24);
    let p = pot;
    for (let j = 1; j <= 23; j++) {
      const y = Math.min(j * 0.186, 3.43);
      const x =
        2.91 + 0.12 * Math.sin(j * 0.59 + s) - Math.max(0, j - 17) * 0.175;
      const next = v(s * x, y + Math.max(0, j - 18) * 0.062, 11.684);
      if (j > 2) {
        stem(p, next, 0.039, 0.025);
        p = next;
      }
      const size = (j < 7 ? 0.18 : 0.276) + rand() * 0.15;
      bush(p, size, 10, "#6e974b");
      if (j > 2 && rand() < 0.82) {
        for (let l = 0; l < 6; l++) {
          const tint = rand() > 0.37 ? "#f0549a" : "#d42d87";
          const d = v(rand() - 0.5, rand() - 0.5, 0.62).normalize();
          const at = p.clone().addScaledVector(d, size * 0.62);
          leaves.sprig(
            at.clone().lerp(p, 0.5),
            v(-d.z, 0, d.x).normalize(),
            size * 0.97,
            "#78913e",
            0.82,
          );
          leaves.sprig(
            at,
            v(rand() - 0.5, rand() - 0.5, 0.82).normalize(),
            0.19 + rand() * 0.22,
            tint,
            1.13,
          );
        }
      }
    }
    for (let i = 0; i < 32; i++) {
      bush(
        v(s * (3.28 + 0.445 * i), 0.26, 9.25 + rand() * 0.39),
        0.44 + rand() * 0.38,
        10,
        green[i % 4],
      );
    }
    for (let i = 0; i < 32; i++) {
      const z = 12.83 + i * 0.349;
      const x = 1.96 + rand() * 0.23;
      const tint = blooms[Math.floor(i / 6) % blooms.length];
      bush(v(s * x, 0.14, z), 0.31 + 0.21 * rand(), 9, green[i % 4]);
      for (let j = 0; j < 3; j++)
        petals.bloom(
          s * (x - 0.35 + rand() * 0.56),
          -0.025,
          z + rand() * 0.33,
          0.38 + rand() * 0.35,
          tint,
        );
    }
    contact(s * 2.08, -0.04, 17.92, 1.46, 15);
    contact(pot.x, 0.006, pot.z, 0.98, 0.93);
    olive(s < 0 ? -4.33 : 5.17, s < 0 ? 14.72 : 16.37, s < 0 ? 1.23 : 1.08);
    olive(10.85 * s, 12.4 + rand() * 2, 1.34, true);
    olive(7.86 * s, 21.14, 1.36, true);
    for (let i = 0; i < 4; i++)
      olive(s * (16 + rand() * 1.75), 10 + 4 * i, 1 + rand() * 0.65, true);
    bench(space, finishes, s);
  }
  gardenWall(space, finishes);
  for (let i = -5; i <= 5; i++)
    olive(i * 3.59 + rand(), 26 + rand() * 2, 1 + rand() * 0.7, true);
  for (let i = -23; i <= 23; i++) {
    if (Math.abs(i) < 3) continue;
    bush(
      v(i * 0.748, 0.48, 23.38),
      0.84 + rand() * 0.46,
      17,
      green[Math.abs(i) % 4],
    );
  }
  leaves.finish();
  petals.finish();
}

function upperHallFront(space: Space, finishes: Finishes) {
  const { box, board, mesh } = space;
  const stone = finishes.texture(limestone);
  hallWindow(
    space,
    finishes,
    housePlants(space, finishes),
    1,
    new T.MeshBasicMaterial({
      map: finishes.texture(reflectedTrees),
      transparent: true,
      depthWrite: false,
    }),
  );
  box(0, 5.86, 4.1, 5.7, 3.8, 0.18, cream, stone);
  box(0, 3.85, 6.25, 5.7, 0.3, 4.5, oak);
  box(0, 7.61, 6.25, 5.7, 0.24, 4.5, cream);
  const triangle = new T.Shape();
  triangle.moveTo(-2.87, 7.56);
  triangle.lineTo(0, 9.34);
  triangle.lineTo(2.87, 7.56);
  triangle.closePath();
  mesh(
    new T.ExtrudeGeometry(triangle, { depth: 0.28, bevelEnabled: false }),
    space.surface(cream, stone),
    0,
    0,
    8.35,
  );
  board(0, 7.53, 8.68, 5.78, 0.24, 0.25, oak);
  board(0, 8.38, 8.69, 0.13, 1.53, 0.17, oak);
  for (const s of sides) {
    box(s * 2.7, 5.6, 7.93, 0.36, 4, 1.2, cream, stone);
    board(s * 2.55, 5.6, 8.68, 0.19, 4, 0.2, oak);
    box(
      s * 1.52,
      8.524,
      4.58,
      3.67,
      0.14,
      9.26,
      "#ffffff",
      finishes.texture(roofTiles),
    ).rotation.z = -s * 0.55;
    board(s * 1.51, 8.405, 9.15, 3.62, 0.21, 0.21, oak).rotation.z = -s * 0.55;
  }
  space.cyl(0, 6.96, 6.5, 0.018, 0.018, 1.1, pine);
  space.cyl(0, 6.34, 6.5, 0.14, 0.36, 0.25, "#d69d4b");
}

export function entrance(space: Space, finishes: Finishes) {
  paving(space, finishes);
  wings(space, finishes);
  portico(space, finishes);
  upperHallFront(space, finishes);
  upperWing(space, finishes, 1);
  upperWing(space, finishes, 1, true);
  gardens(space, finishes);
}
