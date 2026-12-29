import * as T from "three";
import {
  roomTints,
  timberGrain,
  type Finishes,
  type Space,
} from "../architecture";
import { housePlants } from "../interior/plant";
import { paint, plaster } from "../textures";
import { classroomLeaves } from "./frontDoor";
import { doors, hallWidth, classroomThreshold } from "./layout";
import {
  offset,
  rise,
  tread,
  steps,
  first,
  run,
  turn,
  landing,
  midHeight,
  floor,
} from "./stairLayout";

const oak = "#91603d",
  edge = "#ce9c63",
  rail = "#345449";
const half = Math.PI / 2;
const sides = [-1, 1];
export const sidelightWidth = 0.58;

// Leave a view of the stair through a fixed glass panel next to each leaf.
// This makes the change of floor visible even when motion is reduced.
export function sidelight(
  { box, mesh }: Space,
  { wood }: Finishes,
  at: number,
  upstairs: boolean,
  level = 0,
) {
  // The lower doorway faces the opposite direction in upper-room coordinates.
  const side = level < 0 ? -1 : 1;
  const center = at + side * (0.83 + sidelightWidth / 2);
  const wall = upstairs ? classroomThreshold : hallWidth;
  function trim(w: number, h: number, offset: number, y: number) {
    return upstairs
      ? box(center + side * offset, y + level, wall, w, h, 0.155, oak, wood)
      : box(wall, y, center + offset, 0.155, h, w, oak, wood);
  }
  trim(0.065, 1.53, sidelightWidth / 2 - 0.032, 1.625);
  trim(sidelightWidth, 0.084, 0, 0.901);
  trim(sidelightWidth, 0.072, 0, 2.329);
  trim(sidelightWidth, 0.043, 0, 1.948);
  const glazing = new T.MeshBasicMaterial({
    color: "#c4d9dd",
    transparent: true,
    opacity: 0.095,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const pane = mesh(
    new T.PlaneGeometry(sidelightWidth, 1.476),
    glazing,
    upstairs ? center : wall,
    1.612 + level,
    upstairs ? wall : center,
  );
  pane.rotation.y = upstairs ? Math.PI : -half;
  pane.castShadow = pane.receiveShadow = false;
}

function oppositeSign() {
  const { name, ages } = doors.find((room) => room.age === "9-12y")!;
  return paint(768, 224, (c) => {
    c.fillStyle = "#fff6de";
    c.fillRect(0, 0, 768, 224);
    c.textAlign = "center";
    c.fillStyle = "#334e3c";
    c.font = "bold 60px Georgia, serif";
    c.fillText(name, 384, 94, 710);
    c.font = "46px system-ui";
    c.fillText(ages, 384, 173, 710);
  });
}

// Extend the view through the open stair door to the opposite classroom.
// In this scene the hallway runs along X, one storey below the classroom.
function lowerLanding(space: Space, finishes: Finishes, x: number) {
  const { box, board, mesh, surface, frame, contact, cyl } = space;
  const { wood, cloth } = finishes;
  const near = classroomThreshold,
    far = near - 2 * hallWidth,
    mid = near - hallWidth;
  const y = -floor,
    trim = "#fffdf7",
    green = "#517160";
  const width = 8.6;
  box(x, y - 0.061, mid, width, 0.1, 2 * hallWidth, oak);
  for (let i = 0; i < 24; i++) {
    box(
      x,
      y - 0.014,
      far + ((i + 0.5) * hallWidth) / 12,
      width,
      0.028,
      hallWidth / 12 - 0.002,
      ["#bd9067", "#bd9371", "#cea578"][i % 3],
      wood,
    );
  }
  box(x, y + 0.008, mid, width, 0.012, 1.66, "#8c402c", cloth);
  box(x, y + 3.54, mid, width, 0.15, 2 * hallWidth, trim).castShadow = false;
  board(x, y + 3.36, mid, 0.18, 0.19, 2 * hallWidth, oak);
  cyl(x, y + 3.1, mid, 0.014, 0.014, 0.5, "#5a5140");
  cyl(x, y + 2.85, mid, 0.13, 0.33, 0.32, "#e1ba7e", cloth);
  cyl(x, y + 2.694, mid, 0.319, 0.319, 0.012, "#fff9e6");
  for (const dir of sides) {
    box(x + (dir * width) / 2, y + 1.8, mid, 0.12, 3.6, 2 * hallWidth, trim);
    for (const [d, w] of [
      [0.74, 0.045],
      [0.68, 0.016],
    ])
      box(x, y + 0.016, mid + dir * d, width, 0.009, w, trim);
  }

  const leaf = classroomLeaves(space, finishes);
  // The unvisited room ends at its closed door, including the shadow gap
  // between the leaf and its frame.
  box(x, y + 1.18, far - 0.05, 1.52, 2.36, 0.05, "#4e3620");
  for (const dir of sides) {
    const open = dir > 0;
    const z = open ? near : far;
    const left = open ? 0.83 + sidelightWidth : 0.76;
    function panel(a: number, b: number, height = 3.67) {
      const center = x + (a + b) / 2;
      box(center, y + height / 2, z + dir * 0.087, b - a, height, 0.17, trim);
      box(center, y + 0.43, z - dir * 0.029, b - a, 0.86, 0.062, green);
      for (const h of [0.08, 0.875])
        board(center, y + h, z - dir * 0.08, b - a, 0.095, 0.1, "#385746");
    }
    panel(-width / 2, -left);
    panel(0.76, width / 2);
    if (open) {
      panel(-left, -0.76, 0.86);
      sidelight(space, finishes, x, true, y);
    }
    box(
      x + (0.76 - left) / 2,
      y + 3.015,
      z + dir * 0.087,
      left + 0.76,
      1.31,
      0.17,
      trim,
    );
    for (const side of sides)
      board(x + side * 0.78, y + 1.22, z, 0.102, 2.44, 0.39, "#926442");
    board(x, y + 2.43, z, 1.72, 0.13, 0.39, "#926442");
    const hinge = new T.Group();
    hinge.position.set(x + 0.74, y, z - dir * 0.12);
    space.scene.add(hinge);
    leaf(hinge, dir, roomTints[open ? "12-18y" : "9-12y"], -half);
    if (open) hinge.rotation.y = 1.48;
  }
  mesh(
    new T.PlaneGeometry(1.13, 0.33),
    surface("#ffffff", finishes.texture(oppositeSign)),
    x,
    y + 1.65,
    far + 0.22,
  ).castShadow = false;
  const bench = x - 2.53;
  frame(bench, y + 1.8, far + 0.06, 0.94, 1.13, "poppy");
  board(bench, y + 0.46, far + 0.33, 1.72, 0.068, 0.5, "#b47f50");
  for (const end of [-0.77, 0, 0.77])
    board(bench + end, y + 0.213, far + 0.33, 0.055, 0.426, 0.43);
  contact(bench, y, far + 0.33, 2.34, 1.05);
  housePlants(space, finishes)(bench + 1.31, y, far + 0.39, 1.5, "#ae5939");
}

function downSign() {
  return paint(576, 160, (c) => {
    c.fillStyle = "#22483d";
    c.fillRect(0, 0, 576, 160);
    c.strokeStyle = "#f1d29a";
    c.lineWidth = 3;
    c.strokeRect(8, 8, 560, 144);
    c.beginPath();
    c.lineWidth = 8;
    c.lineJoin = "round";
    c.moveTo(37, 56);
    for (let i = 0; i < 3; i++) {
      c.lineTo(59 + i * 22, 56 + 21 * i);
      c.lineTo(59 + i * 22, 77 + 21 * i);
    }
    c.lineTo(125, 119);
    c.stroke();
    c.fillStyle = "#fff6de";
    c.font = "69px Georgia, serif";
    c.fillText("Downstairs", 161, 103, 377);
  });
}

export function landingSign(
  { mesh, surface }: Space,
  finishes: Finishes,
  hinge: T.Group,
) {
  const panel = mesh(
    new T.PlaneGeometry(0.864, 0.24),
    surface("#ffffff", finishes.texture(downSign)),
    0.74,
    1.76,
    -0.091,
    hinge,
  );
  panel.rotation.y = Math.PI;
  panel.castShadow = false;
}

function diffusedLight() {
  return paint(192, 144, (c) => {
    const tint = c.createLinearGradient(0, 0, 0, 144);
    tint.addColorStop(0, "#accdd9");
    tint.addColorStop(0.66, "#f0f3e7");
    tint.addColorStop(1, "#d4dfca");
    c.fillStyle = tint;
    c.fillRect(0, 0, 192, 144);
    c.fillStyle = "#fffce92c";
    for (let i = 0; i < 192; i += 4) c.fillRect(i, 0, 1.5, 144);
  });
}

// The hall and the classroom are independent scenes. Lay out the same
// return stair in both, measured from its lower door. The two flights rise
// eleven 17.5 cm steps each, meeting at a full-width turning landing.
export function stairs(
  space: Space,
  finishes: Finishes,
  door: number,
  upstairs: boolean,
) {
  const { box, frame, mesh } = space;
  const { wood, texture } = finishes;
  // u measures depth from the door, v is the cross-flight offset.
  function timber(
    u: number,
    y: number,
    v: number,
    depth: number,
    height: number,
    width: number,
    color: string,
    finish?: T.Texture,
    inclination = 0,
    radius = 0,
  ) {
    const m = upstairs
      ? box(
          door + offset - v,
          y - floor,
          classroomThreshold + u,
          depth,
          height,
          width,
          color,
          finish,
          radius,
        )
      : box(
          hallWidth + u,
          y,
          door + offset + v,
          depth,
          height,
          width,
          color,
          finish,
          radius,
        );
    if (finish === wood) {
      // Cut treads across the flight, rails along it. A constant grain
      // scale prevents a whole plank's texture bunching on a thin lip.
      timberGrain(
        m.geometry,
        Math.max(depth, height, width) === width ? 2 : height > depth ? 1 : 0,
        u,
        y,
        v,
      );
    }
    // The high window above the turn washes the landing with daylight.
    // Tint the vertices in stair coordinates so the same board looks the
    // same from the classroom and the hall. No additional light or pass.
    const { position, normal } = m.geometry.attributes;
    const colour = new T.BufferAttribute(
      new Float32Array(position.count * 3),
      3,
    );
    const step = height === 0.038;
    for (let i = 0; i < position.count; i++) {
      const along = u + position.getX(i);
      const across = v + position.getZ(i);
      const above = y + position.getY(i);
      const fromLight = Math.hypot(
        (along - turn - landing) * 0.23,
        across * 0.17,
        (above - 4.8) * 0.17,
      );
      const daylight = 1 / (1 + fromLight * fromLight);
      const edgeFade = T.MathUtils.smoothstep(Math.abs(across), 1.53, 1.97);
      const top = Math.max(0, normal.getY(i));
      const lit = 0.76 + (0.32 + 0.31 * top) * daylight - 0.18 * edgeFade;
      const back = step && Math.sign(position.getX(i)) === -Math.sign(v);
      const light = lit * (back ? 0.79 : 1);
      colour.setXYZ(
        i,
        light,
        light * (0.99 + 0.039 * daylight),
        light * (0.962 + 0.15 * daylight),
      );
    }
    m.geometry.setAttribute("color", colour);
    m.rotation.set(0, upstairs ? -half : 0, inclination, "YXZ");
    return m;
  }
  const end = turn + landing;
  const limewash = texture(plaster);
  timber(end + 0.075, 3.51, 0, 0.15, 7.88, 4.14, "#efe6d6", limewash);
  // Hang the picture between the top of the rail and the underside of
  // the sill. Both scenes use the same height above the landing.
  const railHeight = midHeight + 0.942;
  const railDepth = 0.084;
  const sillHeight = 4.73;
  const sillDepth = 0.077;
  const artHeight =
    (railHeight + railDepth / 2 + sillHeight - sillDepth / 2) / 2;
  frame(
    upstairs ? door + offset : hallWidth + end - 0.041,
    upstairs ? artHeight - floor : artHeight,
    upstairs ? classroomThreshold + end - 0.041 : door + offset,
    0.92,
    1.19,
    "pines",
    upstairs ? Math.PI : -half,
  );
  if (upstairs) {
    // The top landing is level with the classroom floor. Close the shaft
    // above the window heads and around the far side of the turning stair.
    timber(
      first / 2 - 0.04,
      floor - 0.087,
      0,
      first + 0.08,
      0.17,
      3.98,
      "#b58d60",
      wood,
    );
    timber(end / 2, floor + 3.53, 0, end, 0.12, 4.2, "#f7eddb").castShadow =
      false;
    for (const dir of sides) {
      timber(end / 2, 3.18, dir * 2.02, end, 8.35, 0.15, "#f7eddb", limewash);
      timber(1.05, floor + 3.34, dir * 1.86, 2.06, 0.22, 0.17, oak, wood);
    }
    lowerLanding(space, finishes, door + 2 * offset);
    timber(end / 2, -0.064, 0, end, 0.12, 3.98, "#b58d60", wood);
    for (const height of [0, floor]) {
      for (let i = 0; i < 8; i++) {
        timber(
          first / 2,
          height - 0.012,
          (i - 3.5) * 0.49,
          first,
          0.024,
          0.488,
          i % 3 ? "#c59f70" : "#cfaa7b",
          wood,
        );
      }
    }
    // A window on the light well picks up the sun above the return flight.
    const clerestory = mesh(
      new T.PlaneGeometry(2.4, 1.7),
      new T.MeshBasicMaterial({ map: texture(diffusedLight) }),
      door + offset,
      5.627 - floor,
      classroomThreshold + end - 0.015,
    );
    clerestory.rotation.y = Math.PI;
    clerestory.castShadow = clerestory.receiveShadow = false;
    for (const dir of sides) {
      timber(end - 0.043, 5.627, dir * 1.21, 0.107, 1.83, 0.098, rail);
      timber(end - 0.043, 5.627 + dir * 0.858, 0, 0.107, 0.099, 2.51, rail);
      timber(end - 0.036, 5.627, dir * 0.4, 0.069, 1.67, 0.047, rail);
    }
    timber(end - 0.035, 5.63, 0, 0.08, 0.063, 2.36, rail);
    timber(end - 0.059, sillHeight, 0, 0.237, sillDepth, 2.59, oak, wood);
  } else {
    // Keep headroom clear above the half landing and second flight.
    timber(first / 2, floor - 0.087, 0, first, 0.174, 4.0, "#b58d60", wood);
    timber(
      first + run / 2,
      floor - 0.087,
      -offset,
      run + 0.01,
      0.174,
      1.86,
      "#b58d60",
      wood,
    );
    // The piers carry the turning landing down to the ground floor.
    for (const dir of sides) {
      for (const u of [turn + 0.084, end - 0.084])
        timber(
          u,
          midHeight / 2,
          dir * 1.73,
          0.168,
          midHeight,
          0.168,
          oak,
          wood,
        );
    }
  }
  // Only the finished boards reach the walking surface. Keep the
  // structural timber below them even at the exposed front edge.
  const boardDepth = 0.042;
  const supportDepth = 0.212 - boardDepth;
  timber(
    turn + landing / 2,
    midHeight - boardDepth - supportDepth / 2,
    0,
    landing - 0.02,
    supportDepth,
    3.76,
    oak,
    wood,
  );
  const plank = landing / 8;
  for (let i = 0; i < 8; i++) {
    timber(
      turn + (i + 0.5) * plank,
      midHeight - boardDepth / 2,
      0,
      plank - 0.0015,
      boardDepth,
      3.81,
      [edge, "#c89761", "#d0a16c", "#c99965", edge][i % 5],
      wood,
    );
  }
  const pitch = Math.atan2(rise, tread),
    length = Math.hypot(run, rise * (steps - 1));
  for (const dir of sides) {
    const ascending = dir < 0;
    const base = ascending ? 0 : midHeight;
    const center = dir * offset;
    for (let i = 0; i < steps; i++) {
      const u = ascending ? first + i * tread : turn - i * tread;
      const y = base + (i + 1) * rise;
      timber(u, y - rise * 0.56, center, 0.049, rise, 1.81, "#d1b695", wood);
      timber(u, y - 0.037, center, 0.092, 0.032, 1.81, oak, wood);
      if (i < steps - 1)
        timber(
          u - (dir * tread) / 2,
          y - 0.019,
          center,
          tread + 0.036,
          0.038,
          1.83,
          edge,
          wood,
          0,
          0.004,
        );
      for (const side of sides) {
        const column = i === 0 || i === steps - 1;
        const w = column ? 0.065 : 0.026;
        timber(u, y + 0.418, center + side * 0.848, w, 1.049, w, rail);
      }
    }
    for (const side of sides) {
      const v = center + side * 0.848,
        y = base + (rise * (steps + 1)) / 2;
      timber(
        first + run / 2,
        y - 0.224,
        v,
        length + 0.152,
        0.205,
        0.117,
        oak,
        wood,
        -dir * pitch,
      );
      timber(
        first + run / 2,
        y + 0.91,
        v,
        length + 0.175,
        0.081,
        0.086,
        oak,
        wood,
        -dir * pitch,
        0.012,
      );
      timber(
        first + run / 2,
        y + 0.76,
        v,
        length,
        0.04,
        0.05,
        rail,
        undefined,
        -dir * pitch,
      );
    }
    timber(
      turn + landing / 2,
      railHeight,
      dir * 1.78,
      landing,
      railDepth,
      0.093,
      oak,
      wood,
      0,
      0.012,
    );
    for (let i = 1; i <= 6; i++)
      timber(
        turn + (landing * i) / 6,
        midHeight + 0.464,
        dir * 1.78,
        0.036,
        0.944,
        0.036,
        rail,
      );
  }
  timber(end, railHeight, 0, 0.09, railDepth, 3.63, oak, wood, 0, 0.012);
  for (let i = -6; i <= 6; i++)
    timber(end, midHeight + 0.462, i * 0.255, 0.031, 0.93, 0.031, rail);
  if (upstairs) {
    // Guard the light well next to the top step.
    timber(
      first,
      floor + 0.94,
      -offset,
      0.091,
      0.088,
      1.866,
      oak,
      wood,
      0,
      0.012,
    );
    for (let i = -6; i <= 6; i++)
      timber(
        first,
        floor + 0.463,
        -offset + i * 0.144,
        0.029,
        0.946,
        0.029,
        rail,
      );
  }
}
