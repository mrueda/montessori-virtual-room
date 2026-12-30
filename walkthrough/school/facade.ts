import { schoolFloor } from "../architecture";
import * as T from "three";
import type { Space, Finishes } from "../architecture";
import { loadPanorama } from "../interior/finishes";
import type { housePlants } from "../interior/plant";
import { paint, randomSequence } from "../textures";
import { limestone } from "./gardenTextures";
import { threshold as wall } from "./layout";
import { upperWing } from "./upperWing";

const oak = "#aa7347";
const cream = "#fff4db";
const pine = "#3c6159";
const windows = [4.5, 8, 11.5, 15];
const halfWidth = 1.29;
type Plant = ReturnType<typeof housePlants>;

// Reflect the same yard panorama as the classroom windows, without another
// render pass. Project the reflection onto a distant courtyard wall so the
// greenhouse stays near the centre of the garden as we walk along the glass.
function glass(finishes: Finishes) {
  return new T.ShaderMaterial({
    name: "Garden reflections",
    transparent: true,
    depthWrite: false,
    uniforms: {
      garden: { value: finishes.outside() },
      tint: { value: new T.Color(0xffffff) },
    },
    vertexShader: `
      varying vec3 world;
      void main(){
        world = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader: `
      uniform sampler2D garden;
      uniform vec3 tint;
      varying vec3 world;
      void main(){
        vec3 ray = normalize(world - cameraPosition);
        vec3 mirror = normalize(vec3(ray.x + world.x * ray.z / 19.,ray.y,-ray.z));
        vec2 uv = vec2(atan(mirror.x, -mirror.z) / 3.141593, asin(mirror.y) / 2.094395) + .5;
        vec3 sky = tint * texture2D(garden,uv).rgb;
        float grazing = pow(1. - max(0.,ray.z),3.);
        gl_FragColor = vec4(sky * vec3(.57,.72,.81) + vec3(.025,.051,.056),.40 + .50 * grazing);
        #include <colorspace_fragment>
      }`,
  });
}

// Keep the plaster grain the same size across piers, reveals and cornices.
function stonework({ box }: Space, finishes: Finishes) {
  const stone = finishes.texture(limestone);
  return (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint = cream,
  ) => {
    const m = box(x, y, z, w, h, d, tint, stone);
    const { position, normal, uv } = m.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const u = normal.getX(i) ? position.getZ(i) + z : position.getX(i) + x;
      const v = normal.getY(i) ? position.getZ(i) + z : position.getY(i) + y;
      uv.setXY(i, u / 1.82, v / 1.82);
    }
    return m;
  };
}
type Masonry = ReturnType<typeof stonework>;

// Shallow relief on the masonry is smaller than the cached sun map. One
// shared gradient keeps the contact shadows visible under the eaves and
// ledges without increasing the shadow-map resolution.
function shadowBand() {
  return paint(4, 64, (c) => {
    const falloff = c.createLinearGradient(0, 0, 0, 64);
    falloff.addColorStop(0, "#381e0780");
    falloff.addColorStop(0.3, "#381e073f");
    falloff.addColorStop(1, "#381e0700");
    c.fillStyle = falloff;
    c.fillRect(0, 0, 4, 64);
  });
}
function shadeMasonry(space: Space, finishes: Finishes) {
  const map = finishes.texture(shadowBand);
  map.wrapT = T.ClampToEdgeWrapping;
  const shadow = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    opacity: 0.71,
  });
  return (x: number, y: number, z: number, w: number, h: number) => {
    const m = space.mesh(new T.PlaneGeometry(w, h), shadow, x, y - h / 2, z);
    m.rotation.y = Math.PI;
    m.castShadow = m.receiveShadow = false;
  };
}

// A shallow brick plinth catches splashes below the rendered wall.
function bricks() {
  const rand = randomSequence(292);
  return paint(768, 256, (c) => {
    c.fillStyle = "#cead90";
    c.fillRect(0, 0, 768, 256);
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 8; i++) {
        const x = i * 96 + (j % 2) * 48,
          y = j * 32;
        c.fillStyle = [
          "#a9664a",
          "#b47750",
          "#b77258",
          "#bc7651",
          "#a9745e",
          "#be805e",
        ][Math.floor(rand() * 6)];
        for (const offset of [0, -768]) {
          c.fillRect(x + offset + 1, y + 1, 94, 30);
          c.fillStyle = "#4a271457";
          c.fillRect(x + offset + 1, y + 1, 94, 2);
          c.fillStyle = "#fff6ae27";
          c.fillRect(x + offset + 1, y + 29, 94, 2);
        }
      }
    }
    for (let i = 0; i < 22000; i++) {
      c.fillStyle = i % 3 ? "#56221236" : "#f6edd235";
      c.fillRect(
        rand() * 768,
        rand() * 256,
        0.5 + rand() * 2.2,
        0.6 + rand() * 1.7,
      );
    }
  });
}

function windowBay(
  space: Space,
  finishes: Finishes,
  stone: Masonry,
  glazing: T.Material,
  x: number,
) {
  const { box, mesh } = space;
  const z = wall + 0.15;
  const width = halfWidth * 2;
  const pane = mesh(new T.PlaneGeometry(width, 2.1), glazing, x, 1.99, z);
  pane.rotation.y = Math.PI;
  pane.castShadow = pane.receiveShadow = false;

  // Deep, shaded reveals with an external sill and a finer glazing bead.
  stone(x, 0.91, wall + 0.02, width + 0.24, 0.104, 0.42, "#e8c89f");
  stone(x, 0.845, wall - 0.005, width + 0.16, 0.037, 0.24, "#b58e6b");
  stone(x, 3.083, wall - 0.016, width + 0.22, 0.106, 0.133, "#f7ddbc");
  stone(x, 3.155, wall - 0.038, width + 0.32, 0.049, 0.166);
  for (const d of [-1, 1]) {
    box(x + d * 1.235, 1.99, z, 0.11, 2.1, 0.159, pine);
    box(x + d * 0.409, 1.99, z - 0.015, 0.067, 1.904, 0.13, pine);
    box(x + d * 1.274, 1.99, wall + 0.043, 0.055, 2.08, 0.085, cream);
    box(x + d * 1.188, 1.99, z - 0.065, 0.043, 1.912, 0.056, "#95a38a");
  }
  for (const y of [0.996, 2.405, 2.985]) {
    box(x, y, z - 0.013, 2.36, 0.1, 0.152, pine);
    box(x, y + 0.032, z - 0.095, 2.36, 0.021, 0.029, "#849984");
  }

  // Pleated linen curtains sit inside the room, behind the glazing.
  for (const side of [-1, 1]) {
    const cloth = new T.PlaneGeometry(0.45, 2.31, 20, 2);
    const pos = cloth.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i);
      pos.setZ(i, Math.sin(u * 68) * 0.042);
      pos.setX(i, u * (1 - pos.getY(i) * 0.27) + 0.05 * side * pos.getY(i));
    }
    cloth.computeVertexNormals();
    mesh(
      cloth,
      space.surface("#f2e7ca", finishes.cloth),
      x + side * 1.108,
      1.952,
      wall + 0.446,
    ).rotation.y = Math.PI;
  }
}

// Only build the part of the rooms visible from the terrace. The separate
// floor, shelves and pictures give the windows depth when passing close by.
function classrooms(
  space: Space,
  finishes: Finishes,
  side: number,
  plant: Plant,
) {
  const { box, cyl, frame } = space;
  const { wood } = finishes;
  const rand = randomSequence(side + 21);
  const mid = side * 10;
  schoolFloor(box, wood, mid - 7.45, mid + 7.45, wall, wall + 6);
  // Leave the return stair open through the ceiling below the upper wing.
  if (side < 0) {
    box(-13.55, 3.51, wall + 3, 7.8, 0.12, 6, "#e1cfad");
    box(-6.1, 3.51, -6.32, 7.1, 0.12, 4.36, "#e1cfad");
  } else {
    box(13.6, 3.51, wall + 3, 7.7, 0.12, 6, "#e1cfad");
    box(6.15, 3.51, wall + 0.934, 7.2, 0.12, 1.868, "#e1cfad");
  }
  box(mid, 1.75, wall + (side < 0 ? 6.48 : 6), 14.9, 3.5, 0.15, "#d7cdb5");
  // The wall beside the hallway already contains a working doorway.
  for (const end of [9.76, 17.4])
    box(side * end, 1.75, wall + 3.1, 0.1, 3.5, 5.88, "#d0c8b7");
  if (side < 0) {
    // A low work table is also visible from the open hallway door.
    box(side * 9.69, 0.068, wall + 3.1, 0.058, 0.136, 5.88, oak, wood);
    frame(
      side * 9.68,
      1.84,
      wall + 3.1,
      1.32,
      1.44,
      "pines",
      (-side * Math.PI) / 2,
    );
    space.contact(side * 6.11, 0, wall + 3.1, 2.15, 3.32);
    box(side * 6.11, 0.69, wall + 3.1, 1.08, 0.068, 2.1, "#e2af7b", wood);
    for (const end of [-1, 1]) {
      for (const leg of [-1, 1])
        box(
          side * 6.11 + leg * 0.445,
          0.33,
          wall + 3.1 + end * 0.96,
          0.082,
          0.66,
          0.082,
          oak,
          wood,
        );
      box(
        side * 6.11,
        0.738,
        wall + 3.1 + end * 0.484,
        0.69,
        0.031,
        0.416,
        "#d2a35e",
        wood,
      );
      for (let i = 0; i < 4; i++)
        box(
          side * 6.11 - 0.22 + 0.144 * i,
          0.786,
          wall + 3.1 + end * 0.484,
          0.116,
          0.067,
          0.25,
          i % 2 ? pine : "#b77450",
        );
    }
  }
  for (const [index, v] of windows.entries()) {
    if (side > 0) continue;
    // The first two shelves back onto the stairwell.
    const x = side * v + (index === 0 ? 0.41 : index === 1 ? -0.24 : 0);
    const z = wall + (index < 2 ? 4.04 : 5.54);
    const shade = index % 2 ? "#bba46d" : "#cc9a5d";
    for (const y of [0.14, 0.59, 1.04]) {
      box(x, y, z, 2.94, 0.075, 0.53, shade, wood);
    }
    for (const dx of [-1.4, 0, 1.4])
      box(x + dx, 0.51, z, 0.07, 0.95, 0.49, shade, wood);
    for (let n = 0; n < 9; n++) {
      const height = 0.15 + rand() * 0.21;
      const tint = ["#62837b", "#b46749", "#e2b355", "#5f8f6e", "#a65c44"][
        n % 5
      ];
      box(
        x + side * (0.21 + n * 0.12),
        0.625 + height * 0.5,
        z,
        0.11,
        height,
        0.26,
        tint,
      );
    }
    box(x - side * 0.67, 0.735, z, 0.68, 0.21, 0.33, "#c79d6d", wood);
    frame(
      x,
      1.99,
      z + 0.32,
      1.11,
      1.36,
      index % 3 === 0 ? "pines" : index % 3 === 1 ? "poppy" : "fern",
      Math.PI,
    );
    const lampX = x + side * (index % 2 ? -0.68 : 0.76);
    cyl(lampX, 3.01, wall + 2.36, 0.012, 0.012, 0.9, "#594939", undefined, 8);
    cyl(
      lampX,
      2.52,
      wall + 2.36,
      0.168,
      0.34,
      0.31,
      "#ecb96e",
      finishes.cloth,
      16,
    );
    cyl(
      lampX,
      2.362,
      wall + 2.36,
      0.329,
      0.328,
      0.016,
      "#fff9c8",
      undefined,
      16,
    );
    if (index % 2 === 0) plant(x - side * 0.87, 1.078, z - 0.03, 0.88);
  }
}

// Standing seams and exposed rafter tails break the silhouette of the long
// eaves. The schoolyard's working collector fits below the east drip edge.
function roof(space: Space, finishes: Finishes, side: number) {
  const { box } = space;
  const x = 10.19 * side;
  const pitch = -0.34;
  const slate = "#4d726c";
  const z = wall - 0.415;
  // Stop both lean-tos beneath the upstairs windows.
  const run = 2;
  const sheet = (cx: number, w: number, y: number, h: number, tint: string) => {
    const m = box(
      cx,
      y + (3.3 - run / 2) * Math.sin(pitch),
      z + (run / 2) * Math.cos(pitch),
      w,
      h,
      run,
      tint,
    );
    m.rotation.x = pitch;
  };
  sheet(x, 15.08, 4.995, 0.14, slate);
  for (let i = -14; i <= 14; i++)
    sheet(x + 0.53 * i, 0.032, 5.08, 0.057, "#678079");
  box(x, 3.84, z + 0.033, 15.06, 0.2, 0.11, oak, finishes.wood);
  box(x, 3.946, z - 0.044, 15.11, 0.055, 0.084, "#627d71");
  for (let i = -11; i <= 11; i++) {
    box(
      x + 0.644 * i,
      3.712,
      z + 0.26,
      0.095,
      0.124,
      0.494,
      oak,
      finishes.wood,
    );
  }
  for (const [a, b] of side < 0
    ? [[2.68, 17.71]]
    : [
        [2.68, 9.796],
        [13.804, 17.71],
      ]) {
    box((side * (a + b)) / 2, 3.72, wall - 0.5, b - a, 0.13, 0.16, "#466057");
  }
  box(x, 3.79, wall - 0.563, 15.04, 0.027, 0.059, "#739186");
}

// Keep the grain running along the rails and stiles instead of repeating
// one stretched texture on every door.
function entranceDoor(space: Space, finishes: Finishes, side: number) {
  const { box, block, cyl } = space;
  const x = side * 2.45;
  const z = wall - 0.827;
  block(x, z, 0.136, 1.34);
  function joinery(
    offset: number,
    y: number,
    dz: number,
    w: number,
    h: number,
    d: number,
    tint: string,
  ) {
    const m = box(x + offset, y, z + dz, w, h, d, tint, finishes.wood);
    const { uv, position } = m.geometry.attributes;
    const upright = h > d;
    for (let i = 0; i < position.count; i++) {
      const py = position.getY(i),
        pz = position.getZ(i);
      const u = (upright ? py : pz) / 1.69 + y * 0.61;
      const v = (upright ? pz : py) / 1.13 + dz + offset * 9;
      uv.setXY(i, u, v);
    }
  }
  joinery(0, 1.655, 0, 0.079, 3.28, 1.296, "#855139");
  for (const y of [0.082, 1.01, 3.238])
    joinery(0, y, 0, 0.117, 0.127, 1.087, oak);
  for (const face of [-1, 1]) {
    joinery(0, 1.655, face * 0.607, 0.126, 3.29, 0.129, oak);
    for (const [y, height] of [
      [0.547, 0.685],
      [2.125, 1.944],
    ]) {
      joinery(face * 0.045, y, 0, 0.024, height, 0.911, "#bb885b");
      for (const dir of [-1, 1]) {
        joinery(
          face * 0.05,
          y,
          dir * 0.488,
          0.033,
          height + 0.083,
          0.041,
          "#c18a56",
        );
        joinery(
          face * 0.05,
          y + dir * (height / 2 + 0.021),
          0,
          0.033,
          0.041,
          0.938,
          "#c18a56",
        );
      }
    }
    const handleX = x + face * 0.139;
    const brass = "#d6a652";
    box(x + face * 0.069, 1.14, z - 0.485, 0.023, 0.47, 0.091, "#8d6431");
    cyl(handleX, 1.14, z - 0.485, 0.022, 0.022, 0.382, brass, undefined, 12);
    for (const y of [0.976, 1.304]) {
      box(handleX - face * 0.035, y, z - 0.485, 0.086, 0.04, 0.046, brass);
      cyl(handleX, y, z - 0.485, 0.029, 0.029, 0.046, "#eab963", undefined, 10);
    }
    for (const y of [0.32, 1.68, 2.95])
      cyl(
        x + face * 0.07,
        y,
        z + 0.589,
        0.02,
        0.02,
        0.163,
        "#9f783f",
        undefined,
        10,
      );
  }
}

export function hallWindow(
  space: Space,
  finishes: Finishes,
  plant: Plant,
  face: 1 | -1,
  glazing: T.Material,
) {
  const { board } = space;
  // A real opening keeps the view aligned with the courtyard as visitors move.
  const stone = stonework(space, finishes);
  stone(0, 4.24, 8.49 * face, 5.64, 1.52, 0.28);
  stone(0, 7.34, 8.49 * face, 5.64, 0.56, 0.28);
  for (const side of [-1, 1]) {
    stone(side * 2.37, 6.03, 8.49 * face, 0.9, 2.06, 0.28);
    board(side * 1.86, 6.03, 8.49 * face, 0.14, 2.08, 0.32, pine);
    board(side * 0.62, 6.03, 8.49 * face, 0.085, 2.02, 0.16, pine);
  }
  for (const y of [5.06, 7]) board(0, y, 8.49 * face, 3.84, 0.14, 0.33, pine);
  board(0, 6.55, 8.49 * face, 3.62, 0.075, 0.17, pine);
  stone(0, 7.13, 8.52 * face, 4.12, 0.14, 0.42, "#eedcc1");
  stone(0, 4.97, 8.35 * face, 4.12, 0.14, 0.98, "#eedcc1");
  for (const side of [-1, 1]) plant(side * 1.27, 5.04, 8.09 * face, 0.83);
  const pane = space.mesh(
    new T.PlaneGeometry(3.66, 1.94),
    glazing,
    0,
    6.03,
    8.49 * face,
  );
  if (face < 0) pane.rotation.y = Math.PI;
  pane.castShadow = pane.receiveShadow = false;
}

function entrance(space: Space, finishes: Finishes, plant: Plant) {
  const { box, block, board } = space;
  const { wood } = finishes;
  const metal = "#526f66";
  const gable = wall - 0.34;
  box(0, 3.505, gable + 0.173, 5.56, 0.34, 0.61, oak, wood);
  box(0, 7.505, gable + 0.173, 5.56, 0.34, 0.61, oak, wood);
  box(0, 7.68, gable + 0.07, 5.78, 0.094, 0.48, "#dba069", wood);
  // Enclosed upper hall above the yard entrance.
  const plaster = finishes.texture(limestone);
  hallWindow(space, finishes, plant, -1, glass(finishes));
  box(0, 3.77, 0, 5.98, 0.38, 17, oak, wood);
  schoolFloor(box, wood, -2.95, 2.95, -8.5, 8.5, 4);
  box(0, 7.77, 0, 5.94, 0.26, 17, cream);
  hallWindow(
    space,
    finishes,
    plant,
    1,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.08,
      color: "#b5dbef",
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  const outlook = space.mesh(
    new T.PlaneGeometry(5.6, 3.8),
    new T.MeshBasicMaterial({ map: finishes.outside("upper-entrance") }),
    0,
    5.9,
    8.69,
  );
  outlook.rotation.y = Math.PI;
  outlook.castShadow = outlook.receiveShadow = false;
  box(2.89, 5.9, 1.77, 0.2, 3.8, 13.46, cream, plaster);
  box(2.89, 5.9, -7.47, 0.2, 3.8, 2.06, cream, plaster);
  box(2.89, 7.08, -5.7, 0.2, 1.44, 1.48, cream, plaster);
  box(-2.7, 5.9, 2.2, 0.22, 3.8, 12.6, cream, plaster);
  for (const side of [-1, 1]) {
    box(side * 2.7, 5.9, 7.94, 0.38, 3.8, 1.19, cream, plaster);
    box(side * 2.6, 4.46, 2.17, 0.12, 0.92, 12.62, pine);
    board(side * 2.6, 4.95, 2.17, 0.17, 0.09, 12.62, oak);
  }
  for (const s of [-1, 1]) {
    box(s * 2.7, 5.57, -7.94, 0.38, 4.16, 1.19, cream, plaster);
    board(s * 2.55, 5.56, -8.66, 0.19, 4, 0.2, oak);
    box(s * 1.52, 8.524, -4.08, 3.67, 0.121, 7.12, metal).rotation.z =
      -s * 0.55;
  }
  for (const z of [-8.32, 8.32]) {
    box(0, 4.46, z, 5.85, 0.92, 0.07, pine);
    board(0, 4.95, z, 5.85, 0.09, 0.11, oak);
  }
  // A timber truss and a deep canopy frame the always-open entrance.
  const shape = new T.Shape();
  shape.moveTo(-2.87, 7.632);
  shape.lineTo(0, 9.39);
  shape.lineTo(2.87, 7.632);
  const tympanum = new T.ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: false,
  });
  space.mesh(
    tympanum,
    space.surface("#ffedc9", finishes.texture(limestone)),
    0,
    0,
    gable + 0.21,
  );
  box(0, 8.45, gable + 0.115, 0.127, 1.49, 0.23, oak, wood);
  for (const side of [-1, 1]) {
    const pitch = -side * 0.55;
    box(side * 1.52, 8.524, wall - 0.14, 3.67, 0.121, 2.92, metal).rotation.z =
      pitch;
    for (let i = 0; i < 4; i++) {
      box(
        side * 1.507,
        8.39,
        wall - 1.54 + i * 0.574,
        3.54,
        0.18,
        0.163,
        oak,
        wood,
      ).rotation.z = pitch;
    }
    box(
      side * 1.51,
      8.384,
      wall - 1.625,
      3.55,
      0.059,
      0.046,
      "#e7b77d",
      wood,
    ).rotation.z = pitch;
    box(side * 2.502, 3.571, wall - 0.75, 0.18, 0.173, 1.59, oak, wood);
    box(side * 2.52, 1.73, wall, 0.236, 3.46, 0.344, oak, wood);
    box(
      side * 2.49,
      3.157,
      wall - 0.565,
      0.142,
      0.163,
      1.22,
      oak,
      wood,
    ).rotation.x = 0.74;
    box(side * 2.53, 0.145, wall - 0.058, 0.31, 0.29, 0.357, "#6e634e");

    entranceDoor(space, finishes, side);
    // Keep the longest fronds clear of the handle and the window ledge.
    const potX = 3.63 * side,
      potZ = wall - 1.18;
    plant(potX, 0, potZ, 1.81);
    block(potX, potZ, 0.72, 0.72);
  }
  board(0, 0.01, wall, 4.84, 0.022, 0.28, "#bc875c", 0.002);
  box(0, 9.465, wall - 0.14, 0.172, 0.143, 2.966, metal);
}

export function facade(
  space: Space,
  finishes: Finishes,
  plant: Plant,
  redraw?: () => void,
) {
  const stone = stonework(space, finishes);
  const shade = shadeMasonry(space, finishes);
  const glazing = glass(finishes);
  if (redraw) void loadPanorama(finishes).then(redraw);
  for (const side of [-1, 1]) {
    const mid = side * 10;
    const wallZ = wall + 0.17;

    stone(mid, 3.491, wallZ, 14.9, 0.902, 0.34);
    shade(mid, 3.74, wall - 0.004, 14.9, 0.58);
    function base(x: number, width: number) {
      stone(x, 0.47, wallZ, width, 0.94, 0.34);
      const plinth = space.box(
        x,
        0.319,
        wall - 0.019,
        width,
        0.638,
        0.066,
        "#faeee5",
        finishes.texture(bricks),
      );
      const uv = plinth.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setX(i, (uv.getX(i) * 8 * width) / 14.9);
      stone(x, 0.677, wall - 0.039, width, 0.078, 0.099, "#d3b590");
      shade(x, 0.64, wall - 0.055, width, 0.084);
    }
    if (side > 0) {
      base((2.55 + 13.71) / 2, 13.71 - 2.55);
      base((16.29 + 17.45) / 2, 17.45 - 16.29);
    } else base(mid, 14.9);
    let start = 2.55;
    for (const x of windows) {
      const end = x - halfWidth;
      stone((side * (start + end)) / 2, 1.99, wallZ, end - start, 2.1, 0.34);
      start = x + halfWidth;
      if (side > 0 && x === 15) continue;
      windowBay(space, finishes, stone, glazing, side * x);
      shade(side * x, 0.832, wall - 0.004, 2.74, 0.123);
    }
    stone((side * (start + 17.45)) / 2, 1.99, wallZ, 17.45 - start, 2.1, 0.34);
    classrooms(space, finishes, side, plant);
    roof(space, finishes, side);
  }
  entrance(space, finishes, plant);
  upperWing(space, finishes, -1);
  for (const face of [-1, 1] as const)
    upperWing(space, finishes, face, true, true);
}
