import * as T from "three";
import continents from "../../src/content/geography/continents.json";
import { roomTints, type Space, type Finishes } from "../architecture";
import { paint, plaster } from "../textures";
import { classroomDoors } from "./doors";
import { loadPanorama } from "./finishes";
import { housePlants } from "./plant";

const oak = "#cd9760",
  maple = "#e6bc89",
  walnut = "#895736",
  chalk = "#fff4dd",
  dark = "#25363b",
  teal = "#39665d",
  brass = "#d6ac68",
  blue = "#628491";
const sides = [-1, 1];
const half = Math.PI / 2;

function studio(space: Space, finishes: Finishes) {
  const { box, board, cyl, contact, block, mesh, surface } = space;
  const { cloth, wood } = finishes;
  const plant = housePlants(space, finishes);

  // Plane normals face into the room. Canvas art uses the same lighting
  // as the furniture, except for the computer displays.
  function print(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    map: T.Texture,
    yaw = 0,
    lit = false,
  ) {
    const paper = mesh(
      new T.PlaneGeometry(w, h),
      lit ? new T.MeshBasicMaterial({ map }) : surface("#ffffff", map),
      x,
      y,
      z,
    );
    paper.rotation.y = yaw;
    paper.castShadow = false;
    return paper;
  }
  function title(
    x: number,
    y: number,
    z: number,
    w: number,
    text: string,
    yaw = 0,
    color = teal,
  ) {
    const h = 0.36;
    const label = paint(768, Math.round((768 * h) / w), (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 768, c.canvas.height);
      c.fillStyle = chalk;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "500 " + Math.floor(c.canvas.height * 0.49) + "px Georgia";
      c.fillText(text, 384, c.canvas.height * 0.52, 700);
    });
    board(x, y, z, w + 0.048, h + 0.048, 0.052, oak).rotation.y = yaw;
    print(
      x + Math.sin(yaw) * 0.029,
      y,
      z + Math.cos(yaw) * 0.029,
      w,
      h,
      label,
      yaw,
    );
  }
  function desk(
    x: number,
    z: number,
    w: number,
    d: number,
    h = 0.78,
    tint = maple,
  ) {
    box(
      x,
      h - 0.032,
      z,
      w,
      0.064,
      d,
      tint,
      tint === maple ? wood : undefined,
      0.012,
    );
    for (const dir of sides) {
      const px = x + dir * (w / 2 - 0.1);
      box(px, h - 0.106, z, 0.072, 0.15, d - 0.14, oak, wood);
      for (const side of sides) {
        const pz = z + side * (d / 2 - 0.096);
        box(px, (h - 0.06) / 2, pz, 0.074, h - 0.06, 0.074, oak, wood);
        contact(px, 0, pz, 0.34, 0.31);
      }
      box(
        x,
        h - 0.123,
        z + dir * (d / 2 - 0.12),
        w - 0.21,
        0.116,
        0.045,
        oak,
        wood,
      );
    }
    block(x, z, w, d);
    contact(x, 0, z, w * 1.3, d * 1.66);
  }
  function chair(x: number, z: number, dir = 1, tint = teal) {
    for (const a of sides)
      for (const b of sides) {
        const h = b === dir ? 0.783 : 0.44;
        box(x + a * 0.2, h / 2, z + b * 0.185, 0.035, h, 0.036, walnut, wood);
      }
    board(x, 0.429, z, 0.47, 0.045, 0.453, oak, 0.016);
    box(x, 0.467, z, 0.453, 0.06, 0.443, tint, cloth, 0.03);
    board(
      x,
      0.789,
      z + dir * 0.196,
      0.48,
      0.175,
      0.048,
      oak,
      0.019,
    ).rotation.x = 0.12 * dir;
    contact(x, 0.01, z, 0.9, 0.76);
    block(x, z, 0.49, 0.5);
  }
  function notebook(x: number, y: number, z: number) {
    box(x, y + 0.008, z, 0.445, 0.016, 0.3, teal);
    for (const d of sides) {
      box(x + d * 0.109, y + 0.023, z, 0.21, 0.019, 0.287, chalk);
      for (let i = 0; i < 8; i++)
        box(
          x + d * 0.109,
          y + 0.034,
          z - 0.077 + i * 0.023,
          0.174,
          0.001,
          0.0025,
          "#b8bdb0",
        );
    }
    cyl(
      x + 0.25,
      y + 0.008,
      z,
      0.007,
      0.007,
      0.237,
      "#d18a42",
      undefined,
      6,
    ).rotation.x = half;
    contact(x, y, z, 0.585, 0.44);
  }
  function rug(x: number, z: number, w: number, d: number, col: string) {
    box(x, 0.005, z, w, 0.009, d, col, cloth);
    for (const dir of sides)
      for (const gap of [0.07, 0.112]) {
        box(
          x,
          0.01,
          z + dir * (d / 2 - gap),
          w - gap * 2,
          0.002,
          0.014,
          "#dfc399",
        );
        box(
          x + dir * (w / 2 - gap),
          0.01,
          z,
          0.014,
          0.002,
          d - gap * 2,
          "#dfc399",
        );
      }
  }
  function pendant(x: number, z: number, r = 0.306) {
    cyl(x, 3.54, z, 0.008, 0.008, 1.27, dark, undefined, 8);
    cyl(x, 3, z, 0.048, 0.048, 0.158, brass);
    cyl(x, 2.822, z, 0.11, r, 0.283, teal);
    cyl(x, 2.678, z, r, r, 0.032, brass);
    cyl(x, 2.66, z, r * 0.96, r * 0.96, 0.011, "#ffefd0");
  }
  return {
    ...space,
    ...finishes,
    desk,
    chair,
    plant,
    notebook,
    title,
    print,
    rug,
    pendant,
  };
}
type Studio = ReturnType<typeof studio>;

function architecture(s: Studio, finishes: Finishes, redraw: () => void) {
  const { box, mesh, rand, wood, texture } = s;
  const limewash = texture(plaster);
  classroomDoors(s, finishes, limewash, roomTints["12-18y"]);
  box(0, 3.85, 4.88, 8.5, 0.7, 0.16, chalk, limewash);
  box(0, 2.1, -8.08, 18.3, 4.2, 0.16, chalk, limewash);
  box(0, 4.254, -1.6, 18.25, 0.1, 12.95, "#fff8e4").castShadow = false;
  box(0, -0.093, -1.6, 18, 0.12, 12.8, "#845936");
  // Random stagger and a different slice of the wood grain on each plank.
  for (let i = 0; i < 80; i++) {
    let z = -8;
    while (z < 4.799) {
      const length = Math.min(
        4.8 - z,
        z === -8 ? 0.5 + rand() * 2.2 : 2 + rand() * 1.25,
      );
      const tint = ["#dfb886", "#e9c79b", "#e9c296", "#dfbd97"][i % 4];
      const plank = box(
        (i + 0.5) * 0.225 - 9,
        -0.018,
        z + length / 2,
        length - 0.002,
        0.036,
        0.223,
        tint,
        wood,
      );
      plank.rotation.y = half;
      const uv = plank.geometry.attributes.uv;
      const row = Math.floor(4 * rand());
      for (let j = 0; j < uv.count; j++)
        uv.setXY(j, uv.getX(j) * length * 0.3, (uv.getY(j) + row) / 4);
      z += length;
    }
  }
  for (const d of sides) {
    box(d * 6.625, 2.1, 4.88, 4.75, 4.2, 0.16, chalk, limewash);
    box(d * 6.625, 0.436, 4.78, 4.75, 0.87, 0.04, "#789189");
    box(d * 6.625, 0.876, 4.76, 4.75, 0.05, 0.086, oak, wood);
    const x = 9 * d;
    box(x + d * 0.08, 0.413, -1.6, 0.16, 0.826, 12.8, "#81978b");
    box(x + d * 0.08, 3.8, -1.6, 0.16, 0.8, 12.8, chalk, limewash);
    box(x - d * 0.047, 0.823, -1.6, 0.285, 0.077, 12.8, maple, wood);
    box(x - d * 0.016, 0.082, -1.6, 0.063, 0.17, 12.8, "#587065");
    for (let i = 0; i < 5; i++) {
      const z = -8 + 3.2 * i;
      box(x + d * 0.08, 2.1, z, 0.17, 2.63, 0.32, chalk, limewash);
      box(x - d * 0.007, 2.1, z, 0.18, 2.64, 0.204, oak, wood);
      if (i === 4) continue;
      for (const y of [0.89, 2.705, 3.35])
        box(x + d * 0.03, y, z + 1.6, 0.164, 0.081, 2.98, maple, wood);
      for (const shift of [0.88, 1.6, 2.32])
        box(x + d * 0.04, 2.11, z + shift, 0.134, 2.46, 0.061, maple, wood);
      if (d === 1 && i % 2 === 0)
        box(0, 4.062, z + 1.6, 18, 0.259, 0.245, oak, wood);
    }
    // A view beyond the glass stays still at the skyline as the visitor moves.
    const sphere = new T.SphereGeometry(16, 44, 28, -Math.PI / 2, Math.PI);
    const uv = sphere.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 1 - uv.getX(i), 0.566 + (uv.getY(i) - 0.5) * 1.45);
    const view = mesh(
      sphere,
      new T.MeshBasicMaterial({ map: finishes.outside(), side: T.BackSide }),
      x,
      1.5,
      -1.6,
    );
    view.rotation.y = d > 0 ? Math.PI : 0;
    view.castShadow = view.receiveShadow = false;
    for (const px of [3.25, 8.72])
      box(d * px, 4.025, -1.6, 0.21, 0.31, 12.82, walnut, wood);
    for (const pz of [-7.93, -2.05, 4.65]) {
      box(3.25 * d, 1.966, pz, 0.232, 3.93, 0.232, oak, wood);
      box(3.25 * d, 3.772, pz, 0.34, 0.204, 0.34, walnut, wood);
      s.block(3.25 * d, pz, 0.235, 0.235);
    }
  }
  void loadPanorama(finishes).then(redraw);
  box(0, 0.084, -7.955, 18, 0.168, 0.1, oak, wood);
  box(0, 3.89, -7.91, 18, 0.152, 0.19, walnut, wood);
  box(0, 3.89, 4.699, 18, 0.152, 0.19, walnut, wood);
  box(0, 3.89, -2.05, 18, 0.195, 0.221, walnut, wood);
  s.title(0, 2.601, 4.745, 2.78, "Adolescent Community", Math.PI);
  s.frame(-0.51, 1.687, 4.739, 0.714, 0.891, "fern", Math.PI);
  s.frame(0.51, 1.687, 4.739, 0.714, 0.891, "poppy", Math.PI);
  s.desk(2, 1.65, 1.48, 1, 0.92);
}

// Original wall plates drawn on the canvas so even the lettering can be
// inspected up close without additional network requests.
function anatomyPlate() {
  return paint(520, 730, (c) => {
    c.fillStyle = "#fff6da";
    c.fillRect(0, 0, 520, 730);
    c.textAlign = "center";
    c.fillStyle = "#385453";
    c.font = "italic 42px Georgia";
    c.fillText("Heart and lungs", 260, 73);
    c.lineCap = c.lineJoin = "round";
    function stroke(path: string, tint: string, w: number) {
      c.strokeStyle = tint;
      c.lineWidth = w;
      c.stroke(new Path2D(path));
    }
    function fill(path: string, tint: string) {
      c.fillStyle = tint;
      c.fill(new Path2D(path));
    }
    stroke("M44 98H476M44 633H476", "#b29764", 2);
    stroke("M260 146V278", "#956c51", 42);
    stroke("M260 146V278", "#e9ceab", 35);
    for (let i = 0; i < 8; i++)
      stroke("M243 " + (149 + i * 15) + "h34", "#c39e7a", 4);
    for (const dir of sides) {
      c.save();
      c.translate(260, 0);
      c.scale(dir, 1);
      const lung =
        "M42 220 C64 138 122 199 153 261 S212 432 202 545 Q197 586 170 564 Q128 533 80 531 C35 529 19 510 24 456 C32 398 69 380 36 319 Q12 298 42 220 Z";
      fill(lung, "#de8879");
      stroke(lung, "#aa5c53", 3);
      stroke("M35 458 Q74 394 183 334 M67 410 Q115 405 199 445", "#b4625c", 3);
      for (const path of [
        "M0 266 L84 338 L130 444",
        "M63 320 L90 263",
        "M78 335 L151 317",
        "M102 378L159 403",
        "M121 425 L102 480",
      ]) {
        stroke(path, "#9d5a50", 12);
        stroke(path, "#f8e7c7", 8);
      }
      stroke("M25 354Q61 295 118 352 M63 328L132 395", "#3e7891", 9);
      stroke("M37 388Q72 342 133 373 M84 360L126 320", "#a63c38", 8);
      c.restore();
    }
    stroke("M239 406 C217 293 306 280 300 383 V551", "#963831", 31);
    stroke("M232 376V325 M262 332V293 M281 338L295 311", "#be4d3e", 13);
    stroke("M211 283V540", "#3c7395", 26);
    const heart =
      "M210 368 C229 335 283 349 304 391 C327 431 324 472 317 510 Q312 529 293 517 C216 464 173 443 188 397Q194 378 210 368";
    fill(heart, "#b84c43");
    stroke(heart, "#953d35", 5);
    stroke(
      "M244 380C229 417 253 433 274 454L286 479 M251 432L224 426 M270 451L295 438",
      "#edb8a2",
      5,
    );
    stroke("M246 387Q241 341 297 330", "#467f9a", 19);
    c.font = "22px system-ui";
    c.fillStyle = "#506255";
    c.fillText("H U M A N   A N A T O M Y", 260, 686);
  });
}
function soilPlate() {
  return paint(860, 488, (c) => {
    c.fillStyle = "#24493f";
    c.fillRect(0, 0, 860, 488);
    c.fillStyle = "#f1ebcf";
    c.font = "italic 61px Georgia";
    c.fillText("Soil science", 53, 90);
    c.fillStyle = "#d6b77b";
    c.fillRect(57, 117, 740, 3);
    for (const [i, name] of ["Sand", "Silt", "Clay"].entries()) {
      const x = 171 + i * 258;
      c.save();
      c.beginPath();
      c.arc(x, 266, 94, 0, Math.PI * 2);
      c.strokeStyle = "#f1ebcf";
      c.lineWidth = 4;
      c.stroke();
      c.clip();
      const r = [27, 12, 5][i];
      for (let j = 0; j < 210; j += r * 2) {
        for (let k = 0; k < 220; k += r * 2) {
          c.fillStyle = ["#e5bf81", "#c9916b", "#cf7957"][i];
          c.beginPath();
          c.ellipse(
            x + k - 111 + Math.sin(j) * r * 0.58,
            166 + j,
            r * 0.91,
            r * (i === 2 ? 0.55 : 0.81),
            0.4 * Math.sin(j + k),
            0,
            Math.PI * 2,
          );
          c.fill();
        }
      }
      c.restore();
      c.textAlign = "center";
      c.fillStyle = "#fff6e1";
      c.font = "italic 39px Georgia";
      c.fillText(name, x, 424);
    }
  });
}
function microscope(s: Studio, x: number, y: number, z: number) {
  const { box, cyl, contact } = s;
  const metal = "#92a39f";
  contact(x, y, z, 0.54, 0.42);
  box(x, y + 0.031, z, 0.29, 0.062, 0.276, chalk, undefined, 0.02);
  box(
    x + 0.093,
    y + 0.214,
    z - 0.05,
    0.075,
    0.361,
    0.094,
    chalk,
    undefined,
    0.022,
  ).rotation.z = 0.13;
  box(
    x + 0.038,
    y + 0.373,
    z - 0.023,
    0.172,
    0.074,
    0.127,
    chalk,
    undefined,
    0.028,
  );
  cyl(x - 0.03, y + 0.409, z, 0.069, 0.061, 0.084, chalk);
  for (const d of sides) {
    cyl(
      x + 0.091 + d * 0.057,
      y + 0.19,
      z - 0.05,
      0.048,
      0.048,
      0.051,
      dark,
    ).rotation.z = half;
    cyl(
      x + 0.091 + d * 0.089,
      y + 0.19,
      z - 0.05,
      0.022,
      0.022,
      0.029,
      metal,
    ).rotation.z = half;
    cyl(
      x - 0.033 + d * 0.029,
      y + 0.498,
      z + 0.025,
      0.018,
      0.024,
      0.138,
      dark,
    ).rotation.x = 0.4;
    cyl(
      x - 0.033 + d * 0.029,
      y + 0.552,
      z + 0.048,
      0.024,
      0.024,
      0.025,
      metal,
    ).rotation.x = 0.4;
    cyl(
      x - 0.033 + d * 0.029,
      y + 0.57,
      z + 0.055,
      0.024,
      0.024,
      0.026,
      dark,
    ).rotation.x = 0.4;
  }
  cyl(x - 0.028, y + 0.326, z, 0.048, 0.06, 0.035, dark);
  for (const i of [-1, 0, 1]) {
    cyl(
      x - 0.029 + i * 0.046,
      y + 0.276,
      z,
      0.015,
      0.013,
      0.081,
      metal,
    ).rotation.z = i * 0.35;
    cyl(
      x - 0.029 + i * 0.058,
      y + 0.247,
      z,
      0.014,
      0.014,
      0.012,
      i ? "#b56749" : brass,
    ).rotation.z = i * 0.35;
  }
  box(x - 0.03, y + 0.187, z, 0.202, 0.024, 0.171, dark);
  box(x - 0.03, y + 0.203, z, 0.108, 0.007, 0.048, "#e1f4ef");
  cyl(x - 0.03, y + 0.161, z, 0.04, 0.034, 0.033, metal);
  cyl(x - 0.03, y + 0.083, z, 0.045, 0.054, 0.047, dark);
  cyl(x - 0.03, y + 0.107, z, 0.032, 0.032, 0.008, "#fff8c4");
}

// A relief on a wooden stand beside the microscope. The colours match
// the larger cutaway that opens on the worktable.
function cellStand(s: Studio, x: number, z: number) {
  const { board, box, cyl, oval, contact, target } = s;
  board(x, 1.012, z, 0.555, 0.06, 0.32, walnut);
  contact(x, 0.984, z, 0.76, 0.49);
  cyl(x, 1.112, z, 0.021, 0.021, 0.166, brass);
  box(x, 1.352, z, 0.739, 0.526, 0.123, "#89ac59", undefined, 0.06);
  box(x, 1.352, z + 0.052, 0.676, 0.468, 0.065, "#26685b", undefined, 0.032);
  box(x, 1.352, z + 0.074, 0.647, 0.437, 0.05, "#eedda9", undefined, 0.025);
  oval(x + 0.102, 1.351, z + 0.095, 0.148, 0.116, 0.036, "#91d6c6");
  oval(x - 0.151, 1.337, z + 0.103, 0.092, 0.092, 0.053, "#8461ac");
  oval(x - 0.166, 1.34, z + 0.155, 0.033, 0.033, 0.012, "#553676");
  for (const [dx, dy, a] of [
    [-0.064, 0.153, 0.27],
    [0.155, 0.168, -0.23],
    [-0.201, -0.141, 0.21],
    [0.267, -0.087, -1.23],
  ]) {
    oval(
      x + dx,
      1.352 + dy,
      z + 0.105,
      0.068,
      0.032,
      0.025,
      "#518b37",
    ).rotation.z = a;
  }
  for (const [dx, dy] of [
    [-0.22, 0.135],
    [-0.028, -0.149],
    [0.274, 0.076],
  ]) {
    oval(
      x + dx,
      1.352 + dy,
      z + 0.109,
      0.048,
      0.023,
      0.017,
      "#d66e43",
    ).rotation.z = -0.6;
  }
  for (let i = 0; i < 4; i++) {
    oval(
      x + 0.128,
      1.174 + i * 0.018,
      z + 0.11,
      0.059,
      0.007,
      0.018,
      "#c9963f",
    ).rotation.z = 0.1;
    oval(
      x - 0.294 + i * 0.015,
      1.344,
      z + 0.11,
      0.005,
      0.067,
      0.013,
      "#5578ad",
    ).rotation.z = -0.08;
  }
  target("cell-model", x, 1.352, z + 0.067, 0.78, 0.58, 0.26);
}

function lab(s: Studio) {
  const {
    box,
    board,
    cyl,
    wood,
    plant,
    contact,
    block,
    target,
    mesh,
    texture,
  } = s;
  const counter = "#445659";
  // A continuous worktop, cupboards below, ledges for specimens and a
  // sink on the return. The central island stays reachable from both sides.
  function cabinet(
    x: number,
    z: number,
    w: number,
    depth: number,
    count: number,
  ) {
    block(x, z, w, depth);
    contact(x, 0, z, w * 1.35, depth * 1.65);
    box(x, 0.091, z, w - 0.19, 0.18, depth - 0.14, walnut, wood);
    box(x, 0.508, z, w - 0.08, 0.823, depth - 0.116, "#98653f", wood);
    for (let i = 0; i < count; i++) {
      const u = x + (w * (i + 0.5)) / count - w / 2;
      for (const dir of z < -7 ? [1] : sides) {
        const front = z + dir * (depth / 2 - 0.048);
        for (const y of [0.42, 0.814]) {
          box(
            u,
            y,
            front,
            w / count - 0.033,
            y < 0.5 ? 0.581 : 0.183,
            0.044,
            maple,
            wood,
          );
          box(
            u,
            y < 0.5 ? 0.63 : 0.814,
            front + dir * 0.039,
            0.139,
            0.017,
            0.041,
            dark,
          );
        }
      }
    }
    box(x, 0.947, z, w, 0.071, depth, counter, undefined, 0.01);
  }
  cabinet(0, -7.51, 5.91, 0.833, 9);
  cabinet(0, -4.5, 4.27, 1.14, 7);
  for (const i of sides) {
    s.pendant(i * 1.39, -4.5);
    plant(i * 2.636, 0.982, -7.54, 0.99, teal);
  }
  s.title(0, 3.239, -7.93, 2.52, "Science laboratory");
  board(0, 2.014, -7.92, 2.657, 1.52, 0.087, oak);
  s.print(0, 2.018, -7.87, 2.58, 1.446, texture(soilPlate));
  board(0, 1.25, -7.82, 2.71, 0.053, 0.19, walnut);
  for (const x of [-0.8, -0.645])
    cyl(x, 1.29, -7.8, 0.014, 0.014, 0.094, chalk).rotation.z = half;
  board(2.011, 2.015, -7.93, 1.139, 1.567, 0.043, oak);
  s.print(2.011, 2.015, -7.904, 1.075, 1.5, texture(anatomyPlate));
  target("anatomy-lab", 2.011, 2.014, -7.857, 1.16, 1.564, 0.15);
  for (const y of [1.32, 1.97, 2.62]) {
    board(-2.123, y, -7.798, 1.328, 0.052, 0.372);
    for (let j = 0; j < 5; j++) {
      const x = -2.62 + j * 0.246;
      const tint = [teal, "#9c6746", "#507987", "#648879", "#ad6535"][j];
      cyl(x, y + 0.17, -7.805, 0.092, 0.093, 0.28, tint, undefined, 16);
      cyl(x, y + 0.325, -7.805, 0.095, 0.095, 0.034, brass, undefined, 16);
      box(x, y + 0.178, -7.71, 0.105, 0.067, 0.012, chalk);
    }
  }
  box(0.62, 0.986, -7.466, 0.81, 0.014, 0.477, "#a4b9b1");
  box(0.62, 0.995, -7.466, 0.72, 0.01, 0.405, "#718783");
  cyl(0.62, 1.153, -7.762, 0.019, 0.019, 0.345, "#b5c5c6");
  cyl(0.62, 1.312, -7.641, 0.019, 0.019, 0.272, "#b5c5c6").rotation.x = half;
  cyl(0.62, 1.267, -7.514, 0.019, 0.019, 0.106, "#b5c5c6");
  for (const d of sides)
    cyl(0.62 + 0.16 * d, 1.029, -7.759, 0.036, 0.034, 0.098, brass);
  microscope(s, -1.42, 0.983, -4.496);
  target("plant-cell", -1.42, 1.287, -4.496, 0.68, 0.641, 0.62);
  s.notebook(-0.737, 0.983, -4.425);
  board(0.225, 1.002, -4.431, 1.036, 0.038, 0.462, oak);
  const glass = new T.MeshPhongMaterial({
    color: "#c8e3df",
    transparent: true,
    opacity: 0.22,
    shininess: 60,
    depthWrite: false,
  });
  for (let i = 0; i < 3; i++) {
    const x = -0.09 + i * 0.319,
      z = -4.437;
    mesh(
      new T.CylinderGeometry(0.122, 0.122, 0.364, 28),
      glass,
      x,
      1.209,
      z,
    ).castShadow = false;
    cyl(x, 1.403, z, 0.129, 0.129, 0.048, teal);
    let y = 1.023;
    for (const [j, color] of ["#d9aa67", "#a36b44", "#74482c"].entries()) {
      const h = i === j ? 0.141 : 0.052;
      cyl(x, y + h / 2, z, 0.118, 0.118, h, color);
      y += h;
    }
  }
  target("science-lab", 0.207, 1.222, -4.4, 1.097, 0.606, 0.663);
  cellStand(s, 1.442, -4.523);
  // Propagation bench and a small-scale rain collection model.
  s.desk(-2.47, -2.496, 1.832, 0.761, 0.775);
  box(-2.47, 0.816, -2.496, 1.637, 0.086, 0.588, "#73503a");
  for (let i = 0; i < 5; i++)
    plant(-3.079 + 0.309 * i, 0.859, -2.497, 0.55 + 0.15 * (i % 3));
  target("guide-0", -2.47, 1.097, -2.492, 1.674, 0.59, 0.56);
  board(2.281, 0.049, -2.464, 1.132, 0.099, 0.717, walnut);
  block(2.281, -2.464, 1.132, 0.717);
  for (const x of [2.03, 2.531]) {
    contact(x, 0, -2.46, 0.75, 0.808);
    cyl(x, 0.569, -2.463, 0.221, 0.214, 0.942, teal);
    for (const y of [0.171, 0.462, 0.752, 1.04])
      cyl(x, y, -2.463, 0.23, 0.23, 0.04, "#284f48");
    cyl(x, 0.344, -2.23, 0.023, 0.023, 0.122, brass).rotation.x = half;
    cyl(x, 0.301, -2.185, 0.018, 0.018, 0.092, brass);
    box(x, 0.384, -2.201, 0.079, 0.014, 0.02, "#ba623f");
  }
  target("rainwater", 2.28, 0.685, -2.439, 1.026, 0.941, 0.614);
}

function mapTexture() {
  return paint(800, 400, (c) => {
    c.fillStyle = blue;
    c.fillRect(0, 0, 800, 400);
    c.fillStyle = "#aabc77";
    c.strokeStyle = "#56784d";
    for (const continent of continents) {
      const shape = new Path2D(continent.path);
      c.fill(shape);
      c.stroke(shape);
    }
  });
}

function study(s: Studio) {
  const {
    box,
    board,
    block,
    cyl,
    oval,
    wood,
    cloth,
    rand,
    contact,
    plant,
    chair,
    notebook,
    target,
  } = s;
  const colors = [
    "#597977",
    "#a34e32",
    "#c19449",
    "#3b5760",
    "#b57357",
    "#658146",
    "#cfac68",
    "#97443e",
  ];
  // A pair of tall bookcases with varied stacks and gilt titles.
  function library(x: number, z: number) {
    const w = 2.133;
    block(x, z, w, 0.466);
    box(x, 1.173, z - 0.18, w, 2.346, 0.082, "#8d5f3b", wood);
    for (const dir of sides)
      box(x + dir * (w / 2 - 0.032), 1.173, z, 0.061, 2.346, 0.442, oak, wood);
    for (let i = 0; i < 6; i++) {
      const y = 0.091 + i * 0.442;
      box(x, y, z, w, 0.043, 0.436, maple, wood);
      if (i === 5) continue;
      let u = x - 0.957;
      while (u < x + 0.797) {
        const h = 0.208 + 0.149 * rand(),
          thick = 0.044 + 0.055 * rand(),
          tint = colors[Math.floor(rand() * colors.length)];
        box(u + thick / 2, y + 0.022 + h / 2, z + 0.02, thick, h, 0.237, tint);
        if (rand() > 0.36) {
          box(
            u + thick / 2,
            y + h - 0.037,
            z + 0.14,
            thick * 0.68,
            0.028,
            0.004,
            rand() < 0.5 ? chalk : brass,
          );
        }
        u += thick + 0.004;
      }
    }
    board(x, 2.355, z, w + 0.055, 0.079, 0.487, walnut);
    contact(x, 0, z, w * 1.35, 0.8);
  }
  for (const x of [-7.302, -4.961]) library(x, -7.707);
  target("bookshelf", -6.148, 1.845, -7.52, 4.44, 1.36, 0.39);
  s.title(-6.148, 2.984, -7.938, 2.161, "Study library");
  s.rug(-5.96, -4.193, 4.541, 4.768, "#778c85");
  s.desk(-5.94, -4.344, 3.376, 1.366);
  for (const x of [-7.078, -5.941, -4.804]) {
    for (const dir of sides) chair(x, -4.344 + dir * 0.931, dir);
    notebook(x, 0.78, -4.085);
    box(x, 0.808, -4.734, 0.357, 0.056, 0.274, x < -6 ? blue : "#984631");
    box(x, 0.81, -4.731, 0.361, 0.035, 0.275, chalk);
    s.pendant(x, -4.344, 0.268);
  }
  plant(-5.421, 0.78, -4.449, 0.715, "#d28e4f");
  // A globe on its meridian ring.
  const gx = -6.531,
    gz = -4.5;
  cyl(gx, 0.816, gz, 0.099, 0.12, 0.064, walnut, wood);
  cyl(gx, 0.901, gz, 0.029, 0.036, 0.13, brass);
  s.mesh(
    new T.TorusGeometry(0.217, 0.007, 7, 48),
    s.surface(brass),
    gx,
    1.154,
    gz,
  );
  // Match the Lambert projection of the school's two-hemisphere puzzle map.
  for (const d of sides) {
    const globe = new T.SphereGeometry(
      0.197,
      32,
      28,
      d === 1 ? 0 : Math.PI,
      Math.PI,
    );
    const { uv, normal } = globe.attributes;
    for (let i = 0; i < uv.count; i++) {
      const radius = 170 / Math.sqrt(1 + Math.abs(normal.getZ(i)));
      uv.setXY(
        i,
        (400 + 195 * d + radius * normal.getX(i) * d) / 800,
        0.5 + (radius * normal.getY(i)) / 400,
      );
    }
    const halfGlobe = s.mesh(
      globe,
      s.surface("#ffffff", s.texture(mapTexture)),
      gx,
      1.154,
      gz,
    );
    halfGlobe.rotation.set(0, 0.84, -0.4, "ZYX");
  }
  target("field-notes", -5.941, 0.852, -4.085, 0.772, 0.196, 0.671);
  target("guide-2", gx, 1.154, gz, 0.441, 0.472, 0.39);
  for (const z of [-6.512, -2.576]) {
    plant(-8.361, 0, z, 2.03, "#d09561");
    block(-8.361, z, 0.633, 0.657);
  }
  s.rug(-6.937, 1.426, 3.119, 4.711, "#c38366");
  // Upholstered reading bench beneath the courtyard windows.
  block(-8.163, 1.383, 0.988, 3.242);
  box(-8.163, 0.226, 1.383, 0.939, 0.252, 3.11, walnut, wood, 0.027);
  box(-8.541, 0.639, 1.383, 0.177, 0.823, 3.18, "#56746a", cloth, 0.052);
  for (let i = 0; i < 3; i++) {
    const z = 0.355 + 1.031 * i;
    box(-8.089, 0.431, z, 0.792, 0.19, 1.015, "#759686", cloth, 0.058);
    box(
      -8.395,
      0.744,
      z,
      0.229,
      0.644,
      1.015,
      "#638475",
      cloth,
      0.089,
    ).rotation.z = 0.145;
    if (i !== 1)
      box(
        -8.128,
        0.745,
        z,
        0.223,
        0.433,
        0.464,
        i ? "#efb96a" : "#ca8066",
        cloth,
        0.099,
      ).rotation.z = 0.285;
  }
  for (const dir of sides)
    box(
      -8.156,
      0.583,
      1.383 + dir * 1.594,
      0.963,
      0.413,
      0.18,
      "#507a6e",
      cloth,
      0.054,
    );
  s.desk(-6.604, 1.428, 0.879, 1.409, 0.502);
  notebook(-6.629, 0.502, 1.636);
  plant(-6.632, 0.502, 1.124, 0.633);
  for (const x of [-7.381, -5.819])
    s.frame(x, 1.933, 4.714, 1.064, 1.346, x < -7 ? "pines" : "poppy", Math.PI);
  plant(-8.231, 0, 3.961, 2.091);
  block(-8.231, 3.961, 0.623, 0.623);
  // A working produce stand on the boundary of the study space.
  s.desk(-3.601, 1.929, 2.236, 0.945, 0.885);
  s.pendant(-3.6, 1.929);
  const x = -3.435,
    z = 1.94;
  for (const dir of sides) {
    box(x + dir * 0.505, 0.99, z, 0.03, 0.203, 0.647, oak, wood);
    for (let i = 0; i < 2; i++)
      box(
        x,
        0.926 + i * 0.099,
        z + dir * 0.308,
        1.039,
        0.074,
        0.024,
        maple,
        wood,
      );
  }
  board(x, 0.901, z, 0.991, 0.029, 0.619, walnut);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) {
      const px = x - 0.375 + 0.188 * i,
        pz = z - 0.183 + 0.183 * j;
      oval(
        px,
        0.998,
        pz,
        0.085,
        0.082,
        0.084,
        (i + j) % 3 ? "#b54530" : "#a1a640",
      );
      cyl(px, 1.083, pz, 0.005, 0.006, 0.039, walnut, undefined, 6).rotation.z =
        0.21;
      oval(px + 0.024, 1.087, pz, 0.03, 0.006, 0.019, "#486933").rotation.z =
        0.36;
    }
  box(-4.331, 0.931, z, 0.405, 0.093, 0.379, teal, undefined, 0.014);
  cyl(-4.331, 1.004, z, 0.118, 0.077, 0.061, dark);
  cyl(-4.331, 1.069, z, 0.224, 0.117, 0.086, "#b2c1bb");
  cyl(-4.331, 1.113, z, 0.195, 0.195, 0.004, "#849a94");
  target("market", -3.543, 1.047, 1.941, 1.235, 0.413, 0.758);
  target("guide-1", -4.341, 1.061, 1.932, 0.472, 0.395, 0.457);
}

function display(index: number) {
  return paint(640, 354, (c) => {
    c.fillStyle = "#ece7d9";
    c.fillRect(0, 0, 640, 354);
    c.fillStyle = "#275351";
    c.fillRect(0, 0, 640, 54);
    c.fillStyle = chalk;
    c.font = "23px system-ui";
    c.fillText(["Rainfall", "Farm shop", "Seedling journal"][index], 27, 36);
    c.fillStyle = "#fffef9";
    c.fillRect(20, 73, 429, 260);
    c.strokeStyle = "#cbd3c7";
    c.lineWidth = 1.75;
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(44, 100 + i * 41);
      c.lineTo(422, 100 + i * 41);
      c.stroke();
    }
    if (index === 1) {
      let angle = 0;
      for (const [i, width] of [0.36, 0.24, 0.28, 0.12].entries()) {
        c.beginPath();
        c.arc(227, 204, 82, angle, (angle += 2 * Math.PI * width));
        c.strokeStyle = [teal, "#cc8154", brass, blue][i];
        c.lineWidth = 44;
        c.stroke();
      }
    }
    if (index === 2) {
      for (const dir of sides) {
        c.beginPath();
        c.strokeStyle = dir === 1 ? teal : "#ce724a";
        c.lineWidth = 5;
        for (let i = 0; i < 12; i++)
          c.lineTo(
            49 + i * 32,
            283 - i ** 1.11 * (9 + dir * 2) + 8 * Math.sin(i + dir),
          );
        c.stroke();
      }
    }
    for (let i = 0; i < 12; i++) {
      if (index === 0) {
        c.fillStyle = "#598c9a";
        c.fillRect(49 + i * 31, 304, 19, -76 - Math.cos(1.13 * i) * 41 - i * 7);
      }
      c.fillStyle = "#fffdf3";
      c.fillRect(463, 73 + i * 22, 157, 20);
      c.fillStyle = "#a5b8ab";
      c.fillRect(472, 82 + i * 22, 83, 4);
      c.fillRect(578, 82 + i * 22, 31, 4);
    }
  });
}
function computers(s: Studio) {
  const { box, board, cyl, plant, block, oval, contact, cloth } = s;
  s.desk(6.086, -1.207, 4.611, 1.075, 0.789);
  s.title(6.118, 2.57, -1.925, 2.126, "Computer studio", 0, "#3d606f");
  for (let i = 0; i < 3; i++) {
    const x = 4.643 + 1.442 * i;
    box(x, 0.809, -1.409, 0.461, 0.037, 0.27, "#77878c", undefined, 0.008);
    box(x, 1.002, -1.479, 0.139, 0.419, 0.068, "#67777b", undefined, 0.008);
    box(x, 1.251, -1.381, 0.933, 0.561, 0.074, dark, undefined, 0.016);
    box(x, 1.001, -1.341, 0.918, 0.05, 0.011, "#8b9898");
    s.print(x, 1.272, -1.342, 0.895, 0.482, display(i), 0, true);
    oval(x, 1.001, -1.331, 0.01, 0.01, 0.004, teal);
    box(x, 0.795, -0.953, 1.067, 0.01, 0.433, "#8a9892", cloth);
    box(
      x - 0.066,
      0.81,
      -0.959,
      0.532,
      0.021,
      0.185,
      "#ddd9ca",
      undefined,
      0.008,
    );
    for (let row = 0; row < 5; row++) {
      for (let j = 0; j < 14; j++) {
        if (row === 4 && j > 2 && j < 9) continue;
        box(
          x - 0.299 + j * 0.036,
          0.827,
          -1.021 + row * 0.033,
          0.031,
          0.013,
          0.028,
          dark,
        );
      }
    }
    box(x - 0.098, 0.827, -0.889, 0.209, 0.013, 0.028, dark);
    oval(x + 0.322, 0.825, -0.953, 0.045, 0.032, 0.069, "#e3e1d8");
    contact(x + 0.322, 0.801, -0.954, 0.144, 0.19);
    s.chair(x, -0.291, 1, blue);
    s.pendant(x, -1, 0.263);
  }
  s.target("spreadsheet", 6.086, 1.237, -1.18, 1.133, 0.692, 0.48);
  s.target("data-plots", 4.643, 1.237, -1.18, 1.133, 0.692, 0.48);
  s.target("guide-3", 7.527, 1.237, -1.18, 1.133, 0.692, 0.48);
  for (const x of [3.693, 8.52]) {
    plant(x, 0, 0.423, 1.737, "#9f6544");
    block(x, 0.423, 0.534, 0.534);
  }
  // Pinboard and low sideboard on the return wall.
  const x = 6.55;
  board(x, 1.892, 4.731, 3.432, 1.578, 0.067, walnut);
  box(x, 1.892, 4.686, 3.353, 1.503, 0.028, "#ab7c53", cloth);
  for (let i = 0; i < 6; i++) {
    const u = x - 1.339 + i * 0.532;
    box(
      u,
      1.988,
      4.653,
      0.433,
      0.602,
      0.015,
      i % 2 ? chalk : "#ded6ac",
    ).rotation.z = 0.075 * Math.cos(i * 4);
    cyl(u, 2.227, 4.627, 0.02, 0.02, 0.034, "#be6548").rotation.x = half;
    for (let row = 0; row < 7; row++)
      box(
        u,
        2.087 - 0.047 * row,
        4.642,
        0.244 + 0.05 * Math.sin(row),
        0.007,
        0.004,
        "#9d9681",
      );
    box(u, 1.514, 4.654, 0.235, 0.226, 0.016, i % 2 ? "#a8bea5" : "#efd47c");
  }
  s.desk(x, 4.36, 3.516, 0.574, 0.79);
  plant(x + 1.388, 0.79, 4.305, 0.87);
  for (const dx of [-1.25, -0.618, 0.26]) {
    box(x + dx, 0.952, 4.354, 0.511, 0.327, 0.396, "#bb966b", cloth, 0.017);
    box(x + dx, 1.125, 4.354, 0.54, 0.04, 0.427, oak, undefined, 0.012);
    box(x + dx, 0.978, 4.15, 0.198, 0.083, 0.013, chalk);
  }
}

function music(s: Studio) {
  const { box, board, block, cyl, mesh, cloth, wood, contact, surface } = s;
  // Acoustic wall, high transom and an open entrance on the lab side.
  box(6.128, 2.1, -2.05, 5.75, 4.2, 0.181, "#e1dcc7", s.texture(plaster));
  block(6.128, -2.05, 5.75, 0.181);
  box(3.25, 2.1, -6.323, 0.18, 4.2, 3.354, teal);
  block(3.25, -6.323, 0.18, 3.354);
  box(3.25, 3.437, -3.345, 0.18, 1.525, 2.614, teal);
  for (const z of [-4.65, -2.21]) {
    board(3.25, 1.338, z, 0.261, 2.676, 0.123, oak);
    block(3.25, z, 0.261, 0.123);
  }
  board(3.25, 2.673, -3.437, 0.25, 0.143, 2.625, oak);
  s.title(3.139, 3.037, -3.432, 1.686, "Music room", -half, "#873f34");
  box(6.077, 1.98, -7.927, 5.617, 3.872, 0.135, "#394a4e", cloth);
  for (let i = 0; i < 57; i++)
    box(
      3.403 + 0.096 * i,
      1.983,
      -7.816,
      0.066,
      3.827,
      0.114,
      i % 2 ? walnut : "#996039",
      wood,
    );
  for (let i = 0; i < 4; i++) {
    box(
      4.037 + 1.342 * i,
      1.922,
      -7.71,
      1.081,
      2.387,
      0.131,
      i % 2 ? "#566a69" : "#4d6060",
      cloth,
      0.023,
    );
    box(
      4.037 + 1.342 * i,
      1.922,
      -2.216,
      1.081,
      2.387,
      0.131,
      "#557473",
      cloth,
      0.023,
    );
  }
  for (const z of [-5.62, -6.948]) {
    box(3.371, 1.89, z, 0.114, 2.436, 1.066, "#557473", cloth, 0.03);
    s.frame(3.128, 1.92, z, 0.794, 1.036, z < -6 ? "pines" : "fern", -half);
  }
  s.title(6.041, 2.55, -7.577, 1.891, "Music room", 0, "#853d32");
  s.rug(6.134, -5.931, 4.532, 3.074, "#a66451");
  s.pendant(6.072, -6.239, 0.383);
  // Upright piano with a complete keyboard, pedal lyre and a padded bench.
  const x = 6.073,
    z = -7.186;
  const ebony = "#302f30";
  box(x, 0.677, z, 1.842, 1.343, 0.388, ebony, wood, 0.017);
  board(x, 1.376, z, 1.91, 0.067, 0.46, "#403530");
  board(x, 1.044, z + 0.19, 1.745, 0.551, 0.057, "#342e2b");
  board(x, 1.295, z + 0.222, 1.739, 0.015, 0.013, brass);
  board(x, 0.76, z + 0.371, 1.868, 0.107, 0.436, ebony);
  board(x, 0.871, z + 0.253, 1.768, 0.095, 0.044, "#443834");
  board(x, 0.958, z + 0.312, 0.731, 0.046, 0.16, walnut);
  for (const dir of sides) {
    board(x + 0.879 * dir, 0.422, z + 0.414, 0.093, 0.843, 0.241, ebony);
    board(x + 0.879 * dir, 0.072, z + 0.296, 0.135, 0.123, 0.656, ebony);
    cyl(x + 0.879 * dir, 0.032, z + 0.519, 0.042, 0.042, 0.049, brass);
    board(x + 0.879 * dir, 0.837, z + 0.37, 0.094, 0.093, 0.421, ebony);
    box(
      x + 0.132 * dir,
      1.124,
      z + 0.342,
      0.26,
      0.339,
      0.019,
      chalk,
    ).rotation.x = -0.135;
    for (let n = 0; n < 3; n++)
      for (let line = 0; line < 5; line++) {
        const dy = 0.103 - n * 0.097 - line * 0.008;
        box(
          x + 0.132 * dir,
          1.124 + dy,
          z + 0.356 - 0.135 * dy,
          0.217,
          0.002,
          0.003,
          "#aca69a",
        );
      }
  }
  for (let i = 0; i < 52; i++) {
    const u = x + (i - 25.5) * 0.032;
    box(u, 0.834, z + 0.434, 0.03, 0.039, 0.282, "#fff9e6");
    if ([0, 2, 3, 5, 6].includes(i % 7) && i < 51)
      box(u + 0.016, 0.866, z + 0.38, 0.018, 0.036, 0.168, "#231f23");
  }
  for (const d of [-1, 0, 1])
    board(x + d * 0.081, 0.094, z + 0.278, 0.045, 0.02, 0.2, brass);
  block(x, z + 0.192, 1.892, 0.781);
  contact(x, 0.013, z + 0.193, 2.54, 1.331);
  box(x, 0.491, z + 1.033, 0.894, 0.131, 0.46, ebony, cloth, 0.047);
  for (const a of sides)
    for (const b of sides)
      box(
        x + 0.377 * a,
        0.224,
        z + 1.033 + 0.158 * b,
        0.056,
        0.442,
        0.057,
        ebony,
      );
  block(x, z + 1.033, 0.898, 0.462);
  contact(x, 0.013, z + 1.033, 1.69, 0.872);
  s.target("piano", x, 1.063, z + 0.399, 1.913, 0.722, 0.723);

  // Curved soundboard, contrasting fretboard and three tuners per side.
  function guitar(gx: number, gz: number, tint: string) {
    const body = new T.Shape();
    body.moveTo(0, -0.268);
    body.bezierCurveTo(0.232, -0.255, 0.228, -0.075, 0.149, 0.007);
    body.bezierCurveTo(0.088, 0.098, 0.203, 0.137, 0.129, 0.232);
    body.quadraticCurveTo(0.076, 0.28, 0, 0.266);
    body.quadraticCurveTo(-0.076, 0.28, -0.129, 0.232);
    body.bezierCurveTo(-0.203, 0.137, -0.088, 0.098, -0.149, 0.007);
    body.bezierCurveTo(-0.228, -0.075, -0.232, -0.255, 0, -0.268);
    const shell = new T.ExtrudeGeometry(body, {
      depth: 0.101,
      bevelSegments: 1,
      bevelSize: 0.006,
      bevelThickness: 0.004,
      curveSegments: 9,
    });
    mesh(shell, surface(tint, wood), gx, 0.44, gz);
    for (const [i, t] of [walnut, brass, dark].entries())
      cyl(
        gx,
        0.462,
        gz + 0.112 + i * 0.002,
        0.065 - i * 0.007,
        0.065 - i * 0.007,
        0.009,
        t,
      ).rotation.x = half;
    board(gx, 0.338, gz + 0.121, 0.183, 0.034, 0.017, walnut);
    board(gx, 0.816, gz + 0.102, 0.064, 0.529, 0.03, "#4f332b");
    board(gx, 1.116, gz + 0.102, 0.084, 0.173, 0.032, walnut);
    for (let i = 0; i < 16; i++)
      box(
        gx,
        0.577 + i * 0.019 + i * i * 0.00065,
        gz + 0.12,
        0.064,
        0.003,
        0.004,
        brass,
      );
    for (let i = 0; i < 6; i++) {
      const y = 1.069 + Math.floor(i / 2) * 0.048;
      cyl(
        gx + (i % 2 ? 0.052 : -0.052),
        y,
        gz + 0.102,
        0.008,
        0.008,
        0.034,
        chalk,
        undefined,
        6,
      ).rotation.z = half;
      box(
        gx + (i - 2.5) * 0.009,
        0.72,
        gz + 0.128,
        0.001,
        0.767,
        0.001,
        "#c9b8a6",
      );
    }
    cyl(gx, 0.431, gz - 0.028, 0.016, 0.016, 0.847, dark, undefined, 10);
    for (const side of sides) {
      cyl(
        gx + 0.102 * side,
        0.107,
        gz,
        0.014,
        0.014,
        0.286,
        dark,
        undefined,
        8,
      ).rotation.z = 0.763 * side;
      box(gx + 0.098 * side, 0.187, gz + 0.061, 0.018, 0.019, 0.157, dark);
    }
    contact(gx, 0.011, gz, 0.752, 0.628);
    block(gx, gz, 0.42, 0.367);
  }
  s.target("guide-4", 4.43, 0.735, -6.89, 0.91, 1.235, 0.42);
  guitar(4.184, -6.89, "#e6a14e");
  guitar(4.676, -6.928, "#bd7139");
  for (const [i, px] of [7.54, 8.086].entries()) {
    const h = 0.793 + i * 0.166;
    cyl(px, h / 2, -6.82, 0.208, 0.129, h, "#9f5434", wood);
    for (let j = 0; j < 9; j++) {
      const a = (j * 2 * Math.PI) / 9;
      const lug = cyl(
        px + 0.178 * Math.sin(a),
        h * 0.648,
        -6.82 + 0.178 * Math.cos(a),
        0.008,
        0.008,
        h * 0.543,
        brass,
        undefined,
        6,
      );
      lug.rotation.set(0.099, a, 0, "YXZ");
    }
    cyl(px, h - 0.04, -6.82, 0.218, 0.221, 0.067, dark);
    cyl(px, h, -6.82, 0.214, 0.214, 0.023, chalk);
    cyl(px, 0.037, -6.82, 0.145, 0.145, 0.052, dark);
    contact(px, 0.011, -6.82, 0.809, 0.658);
    block(px, -6.82, 0.481, 0.473);
  }
  for (const px of [4.074, 8.163]) {
    s.chair(px, -4.37, 1, "#b26955");
    const u = px < 6 ? px + 0.196 : px - 0.196;
    cyl(u, 0.561, -5.169, 0.012, 0.013, 1.123, dark, undefined, 12);
    cyl(u, 0.041, -5.169, 0.061, 0.159, 0.059, dark, undefined, 16);
    box(u, 1.095, -5.169, 0.483, 0.32, 0.021, dark).rotation.x = 0.317;
    box(u, 0.945, -5.094, 0.483, 0.024, 0.094, dark);
    block(u, -5.169, 0.472, 0.261);
    contact(u, 0.014, -5.169, 0.591, 0.466);
  }
}

export function upperFloor(
  space: Space,
  finishes: Finishes,
  redraw: () => void,
): void {
  const s = studio(space, finishes);
  architecture(s, finishes, redraw);
  lab(s);
  study(s);
  computers(s);
  music(s);
}
