import * as T from "three";
import { beds, reading, tanks } from "../../src/activities/community/model";
import type { Space, Finishes } from "../architecture";
import { paint, randomSequence } from "../textures";
import type { Pose } from "./layout";
import { irrigate, irrigationSession } from "./irrigationState";

const center = 11.8;
const tankZ = -9.67;
const tankX = [center + 0.51, center - 0.51];
const bedX = [center + 1.23, center - 1.02];
const bedWidth = [1.5, 2];
const bedStart = -11.36;
const iron = "#466057";
const brass = "#c49453";

export const irrigationPose: Pose = {
  x: center,
  z: -17.8,
  yaw: Math.PI,
  pitch: -0.16,
};

export function irrigationView(w: number, h: number) {
  // Look back at the school from above the lawn. Leave room below the beds
  // for the project controls, including narrow phones and short landscape.
  const target = new T.Vector3(center, 0.33, h < 645 ? -12.3 : -12.12);
  const distance = Math.max(
    h > w ? 6.55 : 7.7,
    h < 560 ? 9.4 : h < 645 ? 8.6 : 0,
    (4.65 * h) / w,
  );
  const eye = target
    .clone()
    .add(new T.Vector3(0, 0.82 * distance, -0.572 * distance));
  return { eye, target };
}

function soil() {
  return paint(256, 256, (c) => {
    const rand = randomSequence(994);
    c.fillStyle = "#d8c3a9";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9500; i++) {
      c.fillStyle = i % 3 ? "#291c134f" : "#fff7e57d";
      c.fillRect(
        rand() * 256,
        rand() * 256,
        0.5 + rand() * 3,
        0.5 + rand() * 2,
      );
    }
  });
}

function label(
  space: Space,
  x: number,
  y: number,
  z: number,
  width: number,
  text: string,
  angle: number,
) {
  const map = paint(512, 144, (c) => {
    c.fillStyle = "#274d44";
    c.fillRect(0, 0, 512, 144);
    c.strokeStyle = c.fillStyle = "#fff6da";
    c.lineWidth = 3;
    c.strokeRect(7, 7, 498, 130);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "600 85px system-ui, sans-serif";
    c.fillText(text, 256, 72, 478);
  });
  const sign = space.mesh(
    new T.PlaneGeometry(width, (width * 144) / 512),
    new T.MeshBasicMaterial({ map }),
    x,
    y,
    z,
  );
  sign.rotation.set(angle, Math.PI, 0);
  sign.castShadow = false;
}

function pipe(space: Space, points: number[][], radius = 0.033, colour = iron) {
  const path = new T.CatmullRomCurve3(
    points.map(([x, y, z]) => new T.Vector3(x, y, z)),
  );
  return space.mesh(
    new T.TubeGeometry(path, points.length * 3, radius, 7, false),
    space.surface(colour),
    0,
    0,
    0,
  );
}

function barrels(space: Space) {
  const { cyl, board, box, block, contact, mesh, scene, target } = space;
  const [main, reserve] = tankX;
  // Collect from the gutter above the patio and divert into the first tank.
  box(center, 3.72, -9, 4, 0.13, 0.16, iron);
  pipe(
    space,
    [
      [13.4, 3.72, -9],
      [13.4, 3.5, -9],
      [13.4, 1.66, -9],
      [13.3, 1.54, -9.07],
      [main + 0.08, 1.54, tankZ],
      [main, 1.48, tankZ],
      [main, 1.29, tankZ],
    ],
    0.057,
  );
  for (const height of [3.43, 1.79])
    cyl(13.4, height, -9, 0.076, 0.076, 0.062, brass);
  board(center, 0.29, tankZ, 2, 0.09, 0.94, "#a76e42");
  for (const x of [center - 0.82, center + 0.82])
    board(x, 0.135, tankZ, 0.14, 0.27, 0.86, "#946340");
  block(center, tankZ, 2, 0.94);
  contact(center, 0, tankZ, 3, 1.6);
  block(13.4, -9, 0.14, 0.14);

  const indicators = tankX.map((x, i) => {
    const radius = i ? 0.32 : 0.385;
    const colour = i ? "#4d877e" : "#356b65";
    mesh(
      new T.CylinderGeometry(radius, radius, 0.9, 32, 1, true),
      new T.MeshLambertMaterial({ color: colour, side: T.DoubleSide }),
      x,
      0.79,
      tankZ,
    );
    cyl(x, 0.35, tankZ, radius, radius, 0.02, "#173e3c");
    for (const y of [0.365, 0.55, 1.04, 1.22])
      mesh(
        new T.TorusGeometry(radius, 0.022, 6, 32),
        space.surface(iron),
        x,
        y,
        tankZ,
      ).rotation.x = Math.PI / 2;
    const rim = mesh(
      new T.TorusGeometry(radius - 0.011, 0.025, 8, 32),
      space.surface(iron),
      x,
      1.247,
      tankZ,
    );
    rim.rotation.x = Math.PI / 2;
    const z = tankZ - radius - 0.037;
    box(x, 0.8, z, 0.147, 0.7, 0.033, "#c4d5ba");
    for (let j = 0; j <= tanks[i] / 10; j++)
      box(
        x - 0.113,
        0.494 + (0.6 * j) / (tanks[i] / 10),
        z,
        0.067,
        0.017,
        0.024,
        "#f1efd0",
      );
    label(space, x, 0.35, z - 0.075, 0.48, tanks[i] + " L", 0.58);
    const gauge = box(
      x,
      0.5,
      z - 0.021,
      0.118,
      0.6,
      0.015,
      "#4bb7dc",
      undefined,
      0,
      scene,
    );
    gauge.castShadow = false;
    const surface = mesh(
      new T.CylinderGeometry(radius - 0.001, radius - 0.001, 0.01, 32),
      space.surface("#58b8cd"),
      x,
      0.37,
      tankZ,
      scene,
    );
    surface.castShadow = false;
    const hit = target("rainwater", x, 0.87, tankZ, 0.94, 1.27, 0.92);
    hit.userData.action = i ? "connect" : "rain";
    hit.userData.marker = !i;
    return { gauge, surface };
  });
  for (const x of [main - 0.39, reserve + 0.33])
    box(x, 0.86, tankZ, 0.13, 0.142, 0.142, brass);
  const link = box(
    center - 0.03,
    0.86,
    tankZ,
    0.25,
    0.115,
    0.115,
    brass,
    undefined,
    0,
    scene,
  );
  const linkHit = target(
    "rainwater",
    center - 0.03,
    0.86,
    tankZ,
    0.25,
    0.3,
    0.2,
  );
  linkHit.userData.action = "connect";
  pipe(
    space,
    [
      [main, 0.355, tankZ - 0.18],
      [main, 0.19, tankZ - 0.38],
      [center, 0.06, tankZ - 0.56],
      [center, 0.035, -11.2],
    ],
    0.026,
  );
  return { indicators, link };
}

function plants(
  space: Space,
  x: number,
  z: number,
  column: number,
  rand: () => number,
) {
  const { cyl, mesh, surface } = space;
  const phase = rand() * Math.PI;
  const height = 0.52 + rand() * 0.1;
  for (let i = 0; i < 8; i++) {
    const angle = i * 2.4 + phase;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const leaf = mesh(
      new T.SphereGeometry(1, 6, 4),
      surface(["#789b49", "#547c3c", "#67903c", "#8ca844"][i % 4]),
      x + c * 0.106,
      height - 0.067,
      z + s * 0.106,
    );
    leaf.scale.set(0.064, 0.021, 0.167 + rand() * 0.036);
    leaf.rotation.set(-0.42 - rand() * 0.35, Math.PI / 2 - angle, 0, "YXZ");
  }
  cyl(x, height, z, 0.008, 0.01, 0.42, "#5f8139", undefined, 6);
  const y = height + 0.213;
  for (let i = 0; i < 7; i++) {
    const angle = (i * Math.PI * 2) / 7 + phase;
    const petal = mesh(
      new T.SphereGeometry(1, 6, 3),
      surface(column ? "#fff7da" : "#f5ab4d"),
      x + 0.059 * Math.cos(angle),
      y,
      z + 0.059 * Math.sin(angle),
    );
    petal.rotation.y = Math.PI / 2 - angle;
    petal.scale.set(0.031, 0.021, 0.053);
  }
  cyl(
    x,
    y + 0.012,
    z,
    0.04,
    0.05,
    0.033,
    column ? "#d59137" : "#9d5328",
    undefined,
    10,
  );
}

function planter(space: Space, finishes: Finishes, index: number) {
  const { board, block, contact, box, scene, target } = space;
  const random = randomSequence(321 + index);
  const x = bedX[index],
    width = bedWidth[index],
    area = beds[index] / 10;
  const length = area / width,
    z = bedStart - length / 2;
  const oak = "#b17a4f";
  block(x, z, width + 0.18, length + 0.18);
  contact(x, 0, z, width + 1.12, length + 1.22);
  for (const side of [-1, 1]) {
    for (const y of [0.118, 0.355]) {
      board(
        x + side * (width / 2 + 0.037),
        y,
        z,
        0.074,
        0.23,
        length + 0.154,
        oak,
      );
      board(x, y, z + side * (length / 2 + 0.037), width, 0.23, 0.074, oak);
    }
    for (const edge of [-1, 1]) {
      board(
        x + (side * width) / 2,
        0.26,
        z + (edge * length) / 2,
        0.121,
        0.52,
        0.121,
        "#a66c43",
      );
    }
    board(
      x + side * (width / 2 + 0.037),
      0.49,
      z,
      0.102,
      0.049,
      length + 0.154,
      "#d4a266",
    );
    board(
      x,
      0.49,
      z + side * (length / 2 + 0.037),
      width,
      0.049,
      0.102,
      "#d4a266",
    );
  }
  label(
    space,
    x,
    0.427,
    bedStart - length - 0.173,
    0.95,
    (index ? "B" : "A") + " · " + area + " m²",
    0.82,
  );
  const hit = target("rainwater", x, 0.4, z, width + 0.18, 0.82, length + 0.18);
  hit.userData.action = "bed-" + index;
  const distance = length / area;
  pipe(
    space,
    [
      [center, 0.038, -11.19],
      [center + (x - center) * 0.8, 0.038, -11.19],
      [x, 0.035, -11.19],
      [x, 0.38, -11.23],
      [x, 0.53, -11.33],
      [x, 0.53, -11.46],
      [x, 0.433, -11.56],
      [x, 0.433, -11.96],
      [x, 0.433, bedStart - length + 0.16],
    ],
    0.019,
  );
  return Array.from({ length: area }, (_, n) => {
    const depth = bedStart - distance * (n + 0.5);
    const patch = box(
      x,
      0.24,
      depth,
      width,
      0.33,
      distance,
      "#a5724f",
      finishes.texture(soil),
      0,
      scene,
    );
    patch.material = patch.material.clone();
    patch.castShadow = false;
    for (const side of [-1, 1]) {
      plants(space, x + side * width * 0.255, depth, index, random);
    }
    return patch.material as T.MeshStandardMaterial;
  });
}

// Animate a shower around the collector or a short arc from a dripper to
// the next square metre. One dynamic mesh is shared by all water drops.
function droplets(space: Space) {
  const geometry = new T.BufferGeometry();
  const positions = new T.Float32BufferAttribute(new Float32Array(96 * 9), 3);
  geometry.setAttribute("position", positions);
  const drops = space.mesh(
    geometry,
    new T.MeshBasicMaterial({ color: "#83d6ec", side: T.DoubleSide }),
    0,
    0,
    0,
    space.scene,
  );
  drops.frustumCulled = false;
  drops.castShadow = drops.receiveShadow = false;
  return (bed: number, part: number, progress: number) => {
    drops.visible = progress < 1;
    if (!drops.visible) return;
    const rain = bed < 0;
    for (let i = 0; i < 96; i++) {
      const t = (i * 0.618 + progress * 2) % 1;
      const x = rain
        ? center + Math.cos(i * 6.87) * 1.44
        : bedX[bed] + t * (i % 2 ? 0.46 : -0.46);
      const z = rain
        ? tankZ - 0.4 + Math.sin(i * 2.11) * 0.82
        : bedStart - (part + 0.5) / bedWidth[bed] + 0.18 * Math.cos(i * 7.13);
      const y = rain ? 3.39 - t * 2.24 : 0.55 + 1.42 * t * (1 - t) - 0.13 * t;
      positions.setXYZ(i * 3, x - 0.014, y, z);
      positions.setXYZ(i * 3 + 1, x + 0.014, y, z + 0.012);
      positions.setXYZ(i * 3 + 2, x, y + (rain ? 0.125 : 0.055), z - 0.01);
    }
    positions.needsUpdate = true;
  };
}

export function buildIrrigation(space: Space, finishes: Finishes) {
  const { indicators, link } = barrels(space);
  const soilPatches = beds.map((_, i) => planter(space, finishes, i));
  const animateDrops = droplets(space);
  const dry = new T.Color("#b68160"),
    wet = new T.Color("#4b3428");
  let previous = irrigationSession.read();
  let start = 0,
    duration = 0,
    bed = -1,
    part = 0;
  let fill = reading(previous).levels;
  let from = fill;
  let water = previous.delivered;
  let delivered = water;
  let fresh = true;
  return {
    subscribe: irrigationSession.subscribe,
    tap(data: Record<string, unknown>) {
      const action = data.action;
      if (
        action === "connect" ||
        action === "rain" ||
        action === "bed-0" ||
        action === "bed-1"
      )
        irrigate(action);
    },
    draw(t: number, reduced: boolean) {
      const state = irrigationSession.read();
      if (previous !== state) {
        bed = state.delivered.findIndex((v, i) => v > previous.delivered[i]);
        part =
          bed < 0
            ? 0
            : Math.min(beds[bed] / 10 - 1, state.delivered[bed] / 10 - 1);
        from = fill;
        delivered = water;
        duration = !previous.rained && state.rained ? 1150 : bed >= 0 ? 560 : 0;
        start = t;
        previous = state;
        fresh = true;
      }
      if (!fresh) return false;
      const progress =
        !duration || reduced
          ? 1
          : T.MathUtils.clamp((t - start) / duration, 0, 1);
      const levels = reading(state).levels;
      link.visible = state.connected;
      animateDrops(bed, part, progress);
      fill = levels.map((level, i) =>
        T.MathUtils.lerp(from[i], level, progress),
      );
      water = state.delivered.map((amount, i) =>
        T.MathUtils.lerp(delivered[i], amount, progress),
      );
      indicators.forEach(({ gauge, surface }, i) => {
        const fraction = fill[i] / tanks[i];
        gauge.visible = surface.visible = fraction > 0;
        gauge.scale.y = fraction;
        gauge.position.y = 0.494 + 0.3 * fraction;
        surface.position.y = 0.37 + 0.835 * fraction;
      });
      soilPatches.forEach((patches, i) =>
        patches.forEach(({ color }, n) => {
          color.lerpColors(
            dry,
            wet,
            T.MathUtils.clamp(water[i] / 10 - n, 0, 1),
          );
        }),
      );
      fresh = progress < 1;
      return fresh;
    },
  };
}
