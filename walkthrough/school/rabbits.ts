import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Space, Finishes } from "../architecture";
import type { Pose } from "./layout";
import type { Care } from "../../src/activities/rabbits/model";
import { limestone } from "./gardenTextures";
import { paint, randomSequence } from "../textures";
import { rabbit } from "./rabbitModel";

const centre = -3.94,
  front = -21.15;
const depth = 4,
  width = 4.2;
const floor = -0.04;
const cedar = "#af7649",
  honey = "#d8a574",
  green = "#355849",
  dark = "#543322";

// Look over the sill of the front fence. Frame both rabbits
// in the space beside the controls, or above them on a narrow phone.
export function rabbitView(
  w: number,
  h: number,
  care = false,
): Pose & { eyeHeight: number } {
  // Keep this aligned with the two orientations in FieldPanel. The room
  // camera uses a taller vertical lens only in strict portrait mode.
  const stacked = w <= h;
  const panel = stacked
    ? 0
    : w <= 730
      ? Math.min(374, 0.54 * w)
      : Math.min(386, 0.46 * w);
  if (care) {
    // Leave room for the outward swing on the right, beside the care panel.
    const distance = Math.max(2.95, (3.85 * h) / (w - panel));
    return {
      x: centre + 1.24,
      z: front + distance,
      yaw: Math.atan2(0.47 * panel, h) - Math.atan2(0.47, distance),
      pitch: -0.31 - (stacked ? 0.32 : 0),
      eyeHeight: 0.66 + distance * 0.32,
    };
  }
  const distance = Math.max(
    stacked ? 1.99 : 1.4,
    ((stacked ? 1.27 : 1.71) * h) / (w - panel),
  );
  const eyeHeight = 0.65 + Math.max(0, distance - 1.3) * 0.35;
  const shift = ((w / h > 1.78 ? 0.405 : 0.48) * distance * panel) / h;
  return {
    x: centre + Math.min(0.72, shift),
    z: front - 0.78 + distance,
    yaw: Math.atan2(Math.max(shift - 0.72, 0), distance),
    pitch:
      -Math.atan2(eyeHeight - 0.16, distance) -
      (stacked ? (w === h ? 0.288 : 0.337) : 0),
    eyeHeight,
  };
}

export type RabbitCare = Care;

// Texture filtering keeps the fine wire quiet from across the yard.
function wire() {
  return paint(128, 128, (c) => {
    c.fillStyle = "#262d27";
    for (let i = 0; i < 128; i += 32) {
      c.fillRect(i, 0, 1.35, 128);
      c.fillRect(0, i, 128, 1.3);
    }
  });
}

function nameplate() {
  return paint(512, 108, (c) => {
    c.fillStyle = "#284f43";
    c.fillRect(0, 0, 512, 108);
    c.strokeStyle = c.fillStyle = "#f1dfba";
    c.lineWidth = 2;
    c.strokeRect(5, 5, 502, 98);
    c.textAlign = "center";
    c.font = "bold 60px Georgia, serif";
    c.fillText("Rabbits", 256, 74, 330);
    for (const x of [70, 442]) {
      c.beginPath();
      c.ellipse(x, 66, 21, 17, 0, 0, 2 * Math.PI);
      for (const s of [-1, 1]) {
        c.moveTo(x, 55);
        c.ellipse(x + s * 9, 42, 6, 18, -s * 0.28, 0, 2 * Math.PI);
      }
      c.fill();
    }
  });
}

function fence(
  { box, board, mesh, contact, scene }: Space,
  finishes: Finishes,
) {
  const { wood } = finishes;
  const mid = front - depth / 2,
    half = width / 2;
  const height = 1.69;
  const net = new T.MeshLambertMaterial({
    map: finishes.texture(wire),
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    opacity: 0.75,
  });
  net.forceSinglePass = true;
  function panel(x: number, y: number, z: number, length: number, h: number) {
    const grid = new T.PlaneGeometry(length, h);
    const uv = grid.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) * length) / 0.165, (uv.getY(i) * h) / 0.165);
    const p = mesh(grid, net, x, y, z);
    p.castShadow = false;
    return p;
  }
  const gutter = height - 0.04;
  panel(centre, gutter, mid, width, depth).rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) {
    const x = centre + s * half,
      z = mid + (s * depth) / 2;
    panel(x, 0.79, mid, depth, 1.7).rotation.y = Math.PI / 2;
    for (const [h, t] of [
      [0.035, 0.155],
      [height, 0.12],
    ]) {
      box(
        centre,
        h,
        z,
        width + 0.04,
        t,
        0.072,
        h === height ? green : cedar,
        wood,
      );
      box(x, h, mid, 0.072, t, depth, h === height ? green : cedar, wood);
    }
    for (const dx of [-half, -0.94, 0.94, half]) {
      const px = centre + dx;
      box(px, 0.833, z, 1.75, 0.096, 0.096, cedar, wood).rotation.z =
        Math.PI / 2;
      board(px, 1.74, z, 0.132, 0.075, 0.132, honey);
      contact(px, floor, z, 0.45, 0.45);
      box(px, 0.03, z, 0.11, 0.14, 0.11, "#635b4c");
    }
    box(x, 0.84, mid, 0.09, 1.74, 0.09, cedar, wood);
    box(centre + s * 0.94, height, mid, 0.08, 0.08, 4.1, green, wood);
    for (const y of [0.23, 1.46])
      box(x, y, mid, 0.065, 0.052, depth, honey, wood);
  }
  panel(centre, 0.79, front - depth, width, 1.7);
  panel(centre - 0.58, 0.79, front, width - 1.16, 1.7);
  panel(centre + 1.52, 1.42, front, 1.16, 0.48);
  for (const z of [front - depth, front])
    box(centre, 1.19, z, width, 0.064, 0.08, honey, wood);

  // The right-hand hinges sit just outside the post so the frame clears it.
  const gate = new T.Group();
  gate.position.set(centre + 2.045, 0, front + 0.065);
  scene.add(gate);
  gate.attach(panel(centre + 1.52, 0.65, front, 1.04, 1.0));
  for (const x of [1.035, 2.005])
    gate.attach(
      board(centre + x, 0.635, front + 0.02, 0.07, 1.02, 0.067, cedar),
    );
  for (const y of [0.16, 1.11])
    gate.attach(board(centre + 1.52, y, front + 0.02, 0.9, 0.07, 0.067, honey));
  const brace = board(
    centre + 1.52,
    0.635,
    front + 0.033,
    1.25,
    0.073,
    0.043,
    cedar,
  );
  brace.rotation.z = 0.775;
  gate.attach(brace);
  for (const y of [0.23, 1.1])
    gate.attach(
      board(centre + 1.915, y, front + 0.066, 0.26, 0.067, 0.036, "#343530"),
    );
  gate.attach(
    board(centre + 1.085, 0.936, front + 0.081, 0.18, 0.081, 0.044, "#524a3d"),
  );
  gate.attach(
    board(centre + 1.052, 0.953, front + 0.11, 0.188, 0.025, 0.02, "#c79c4f"),
  );
  // Painted identification board above the viewing pane.
  board(centre, 1.426, front + 0.021, 1.25, 0.284, 0.056, green);
  const plaque = mesh(
    new T.PlaneGeometry(1.19, 0.252),
    new T.MeshLambertMaterial({
      map: finishes.texture(nameplate),
    }),
    centre,
    1.426,
    front + 0.051,
  );
  plaque.castShadow = false;
  return gate;
}

function shelter(
  { box, board, mesh, contact, surface, scene }: Space,
  { wood }: Finishes,
) {
  const x = centre - 0.64,
    z = front - 2.37;
  const roof = "#395a50",
    trim = "#d0a063";
  contact(x, floor, z - 0.42, 3.8, 2.4);
  box(x, 0.014, z - 0.5, 2.28, 0.108, 1.07, dark, wood);
  box(x, 0.47, z - 0.98, 2.28, 0.95, 0.08, "#6b472f", wood);
  for (let i = 0; i < 8; i++) {
    const y = 0.115 + 0.109 * i;
    const c = [honey, "#c38958", "#c28c57"][i % 3];
    for (const s of [-1, 1]) {
      box(x + s * 1.06, y, z - 0.5, 1.03, 0.105, 0.055, c, wood).rotation.y =
        Math.PI / 2;
      box(x + s * 0.94, y, z, 0.28, 0.105, 0.065, c, wood);
    }
    box(x, y, z, 0.72, 0.105, 0.065, c, wood);
    if (i > 3)
      for (const s of [-1, 1])
        box(x + s * 0.58, y, z, 0.44, 0.105, 0.065, c, wood);
  }
  for (const s of [-1, 1]) {
    for (const dx of [0.38, 0.78, 1.096])
      box(x + s * dx, 0.465, z + 0.044, 0.071, 0.86, 0.05, trim, wood);
    board(x + s * 0.58, 0.501, z + 0.045, 0.51, 0.069, 0.061, trim);
    board(x + s * 0.58, 0.067, z + 0.05, 0.51, 0.054, 0.06, trim);
    box(
      x + s * 0.61,
      1.083,
      z - 0.47,
      1.322,
      0.079,
      1.36,
      roof,
      wood,
    ).rotation.z = -s * 0.326;
    board(
      x + s * 0.606,
      1.074,
      z + 0.226,
      1.357,
      0.099,
      0.063,
      green,
    ).rotation.z = -s * 0.326;
    for (let j = 0; j < 10; j++)
      box(
        x + s * 0.622,
        1.122,
        z + 0.114 - 0.126 * j,
        1.31,
        0.021,
        0.022,
        "#54705c",
        wood,
      ).rotation.z = -s * 0.326;
  }
  const gable = new T.Shape();
  gable.moveTo(-1.11, 0);
  gable.lineTo(1.11, 0);
  gable.lineTo(0, 0.387);
  gable.closePath();
  const g = mesh(
    new T.ExtrudeGeometry(gable, { depth: 0.052, bevelEnabled: false }),
    surface(cedar, wood),
    x,
    0.881,
    z - 0.05,
  );
  g.castShadow = false;
  board(x, 0.883, z + 0.028, 2.27, 0.063, 0.071, trim);
  for (const s of [-1, 0, 1])
    box(
      x + s * 0.103,
      1.007,
      z + 0.017,
      0.058,
      0.099,
      0.022,
      dark,
      wood,
      0.008,
    );
  // Shade under the roof, with straw showing in both entrances.
  for (const s of [-1, 1]) {
    const inside = box(
      x + s * 0.58,
      0.283,
      z - 0.75,
      0.484,
      0.443,
      0.035,
      "#38281b",
      wood,
    );
    inside.castShadow = false;
    scene.add(straw(x + s * 0.58, 0.063, z - 0.224, 0.46, 0.046, 0.414, true));
    contact(x + s * 0.58, floor, z + 0.21, 0.76, 0.98);
  }
  // A low ramp reaches both doorways.
  for (const s of [-1, 1]) {
    const px = x + s * 0.58;
    board(px, 0.012, z + 0.303, 0.452, 0.044, 0.567, cedar).rotation.x = 0.181;
    for (let i = 0; i < 5; i++)
      board(
        px,
        0.081 - i * 0.019,
        z + 0.083 + i * 0.106,
        0.43,
        0.015,
        0.029,
        honey,
      ).rotation.x = 0.181;
  }
}

// A little depth and colour variation in each bundle reads as individual
// stems without hundreds of draw calls. Both care states share geometry.
function straw(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  loose = false,
) {
  const rand = randomSequence(418);
  const position: number[] = [],
    colour: number[] = [];
  const gold = ["#f5cb6f", "#e4bc61", "#ebb55f", "#fae1a2", "#b09335"].map(
    (v) => new T.Color(v),
  );
  for (let i = 0; i < (loose ? 1460 : 970); i++) {
    const a = rand() * Math.PI * 2;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const l = loose ? 0.069 : 0.035;
    const px = (rand() - 0.5) * w,
      pz = (rand() - 0.5) * d;
    const py = h * rand();
    const tx = px + l * dx,
      tz = pz + l * dz;
    const ty = py + (loose ? 0.011 : 0.075 + 0.067 * rand());
    position.push(
      px - 0.005 * dz,
      py,
      pz + 0.005 * dx,
      px + 0.005 * dz,
      py,
      pz - 0.005 * dx,
      tx,
      ty,
      tz,
    );
    const { r, g, b } = gold[Math.floor(gold.length * rand())];
    for (const k of [0.54, 0.8, 1.12]) colour.push(r * k, g * k, b * k);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colour, 3));
  geometry.computeVertexNormals();
  const fill = new T.Mesh(
    geometry,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  fill.position.set(x, y, z);
  fill.receiveShadow = true;
  return fill;
}

function supplies(
  { board, box, mesh, scene, contact }: Space,
  finishes: Finishes,
) {
  const x = centre - 0.038,
    z = front - 1.118;
  const { wood } = finishes;
  const feed = straw(x, 0.061, z, 0.37, 0.181, 0.19);
  scene.add(feed);
  box(x, 0.02, z, 0.413, 0.11, 0.21, "#a9743d", wood);
  for (const s of [-1, 1]) {
    board(x + s * 0.198, 0.104, z, 0.032, 0.264, 0.217, cedar);
    for (const y of [0.011, 0.196])
      board(x, y, z + s * 0.108, 0.403, 0.031, 0.023, honey);
    for (let i = 0; i < 8; i++)
      box(
        x + (i - 3.5) * 0.054,
        0.107,
        z + s * 0.102,
        0.019,
        0.169,
        0.02,
        cedar,
        wood,
      );
  }
  contact(x, floor, z, 0.72, 0.45);
  // A level stone keeps the drinking water clear of the long grass.
  const bx = centre + 0.017,
    bz = front - 0.516;
  const stoneTop = floor + 0.05;
  box(
    bx,
    floor + 0.015,
    bz,
    0.354,
    0.07,
    0.337,
    "#c0b49a",
    finishes.texture(limestone),
    0.021,
  );
  contact(bx, floor, bz, 0.76, 0.69);
  contact(bx, stoneTop, bz, 0.322, 0.322);
  const bowl = mesh(
    new T.LatheGeometry(
      [
        [0, 0],
        [0.117, 0],
        [0.125, 0.009],
        [0.136, 0.071],
        [0.134, 0.08],
        [0.125, 0.081],
        [0.118, 0.074],
        [0.109, 0.021],
        [0, 0.021],
      ].map(([r, y]) => new T.Vector2(r, y)),
      36,
    ),
    new T.MeshPhongMaterial({
      color: "#1e7182",
      specular: "#8599a5",
      shininess: 24,
    }),
    bx,
    stoneTop,
    bz,
  );
  bowl.receiveShadow = true;
  const rim = mesh(
    new T.TorusGeometry(0.129, 0.005, 8, 36),
    new T.MeshLambertMaterial({ color: "#fff8e4" }),
    bx,
    stoneTop + 0.078,
    bz,
  );
  rim.rotation.x = Math.PI / 2;
  const water = new T.Group();
  scene.add(water);
  water.position.set(bx, stoneTop + 0.073, bz);
  mesh(
    new T.CircleGeometry(0.117, 36),
    new T.MeshPhongMaterial({
      color: "#84cfde",
      specular: "#d7fbf9",
      shininess: 40,
    }),
    0,
    0,
    0,
    water,
  ).rotation.x = -Math.PI / 2;
  for (const a of [0.51, 3.75])
    mesh(
      new T.RingGeometry(0.091, 0.096, 10, 1, a, 0.7),
      new T.MeshBasicMaterial({ color: "#f8feff" }),
      0,
      0.001,
      0,
      water,
    ).rotation.x = -Math.PI / 2;
  const tx = centre + 0.426,
    tz = front - 1.555;
  box(tx, floor + 0.013, tz, 0.644, 0.036, 0.47, dark, wood);
  const lining = straw(tx, floor + 0.034, tz, 0.577, 0.05, 0.398, true);
  scene.add(lining);
  contact(tx, floor, tz, 1, 0.69);
  for (const s of [-1, 1]) {
    board(tx + s * 0.307, floor + 0.057, tz, 0.042, 0.105, 0.477, cedar);
    board(tx, floor + 0.057, tz + s * 0.217, 0.631, 0.105, 0.035, honey);
  }
  const rand = randomSequence(76);
  const pellets = new T.Mesh(
    mergeGeometries(
      Array.from({ length: 18 }, () =>
        new T.SphereGeometry(0.014, 6, 5).translate(
          tx + rand() * 0.45 - 0.23,
          floor + 0.074,
          tz + rand() * 0.28 - 0.14,
        ),
      ),
    ),
    new T.MeshLambertMaterial({ color: "#483222" }),
  );
  scene.add(pellets);
  water.name = "Water level";
  feed.name = "Hay";
  lining.name = "Bedding";
  return ({ hay, water: full, clean }: Care) => {
    feed.scale.y = hay ? 1 : 0.24;
    water.visible = full;
    lining.material.color.set(clean ? "#fffae5" : "#8c6b51");
    lining.scale.y = clean ? 1.5 : 0.84;
    pellets.visible = !clean;
  };
}

export function rabbitRun(space: Space, finishes: Finishes) {
  const hit = space.target(
    "rabbits",
    centre,
    0.79,
    front - depth * 0.5,
    width,
    1.63,
    depth,
  );
  space.block(centre, front - depth * 0.5, width, depth);
  const gate = fence(space, finishes);
  let progress = 0;
  let target = 0;
  let lastFrame = 0;
  shelter(space, finishes);
  // Willow tunnel, open at both ends. Spaced rods catch a little light
  // through the arch while leaving a clear path to the shelter.
  const tunnelX = centre + 1.238,
    tunnelZ = front - 1.98;
  for (let i = 0; i < 30; i++) {
    const angle = (Math.PI * i) / 29;
    const rod = space.cyl(
      tunnelX + 0.29 * Math.cos(angle),
      floor + 0.296 * Math.sin(angle),
      tunnelZ,
      0.018,
      0.018,
      0.77,
      [cedar, honey, "#80563a"][i % 3],
      finishes.wood,
      7,
    );
    rod.rotation.x = Math.PI / 2;
  }
  for (const s of [-1, 1])
    space.mesh(
      new T.TorusGeometry(0.309, 0.008, 5, 24, Math.PI),
      space.surface(dark),
      tunnelX,
      floor + 0.01,
      tunnelZ + s * 0.314,
    );
  space.contact(tunnelX, floor, tunnelZ, 1.18, 1.52);
  const stock = supplies(space, finishes);
  let freshHay = true;
  let approaching = false;
  let travel = 0;
  let lastHop = 0;
  function care(state: Care) {
    target = state.gateOpen ? 1 : 0;
    approaching = !!state.gateOpen && !!state.nearGate;
    freshHay = state.hay;
    stock(state);
  }
  care({ hay: true, water: true, clean: true });
  const chestnut = rabbit(space, finishes, centre, front, floor, false);
  const dutch = rabbit(space, finishes, centre, front, floor, true);
  const projected = new T.Vector3();
  return {
    get visitingGate() {
      return approaching || travel > 0;
    },
    visitGate(time: number, seconds: number, instant: boolean) {
      const end = approaching ? 3.48 : 0;
      const dt = instant ? 3.48 : lastHop ? (time - lastHop) / 1000 : 0;
      travel += T.MathUtils.clamp(end - travel, -dt, dt);
      chestnut(seconds, freshHay, travel, !approaching);
      dutch(seconds, freshHay, travel, !approaching);
      lastHop = travel === end ? 0 : time;
      return travel !== end;
    },
    proximity(position: T.Vector3) {
      const distance = Math.hypot(position.x - centre, position.z - front);
      return 1 - T.MathUtils.smoothstep(distance, 4, 20);
    },
    swing(time: number, reduced: boolean) {
      if (progress === target) return false;
      const step = reduced ? 1 : lastFrame ? (time - lastFrame) / 650 : 0;
      progress += T.MathUtils.clamp(target - progress, -step, step);
      gate.rotation.y = T.MathUtils.smoothstep(progress, 0, 1) * 1.63;
      lastFrame = progress === target ? 0 : time;
      return progress !== target;
    },
    animate(time: number, camera: T.PerspectiveCamera) {
      if (camera.position.distanceToSquared(hit.position) > 49) return 0;
      projected.set(centre, 0.18, front - 0.78).project(camera);
      if (
        projected.z > 1 ||
        projected.z < -1 ||
        Math.abs(projected.x) > 2 ||
        Math.abs(projected.y) > 2
      )
        return 0;
      const hopping = chestnut(time * 0.001, freshHay);
      const bounding = dutch(time * 0.001, freshHay);
      return hopping || bounding ? 24 : 50;
    },
    care,
  };
}
