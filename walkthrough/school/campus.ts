import * as T from "three";
import {
  buildSpace,
  roomTints,
  type Space,
  type Finishes,
} from "../architecture";
import { doors, threshold, hallWidth } from "./layout";
import { buildIrrigation } from "./irrigation";
import { campusLighting } from "./atmosphere";
import { housePlants } from "../interior/plant";
import { porch } from "./porch";
import { classroomHandles, frontDoor } from "./frontDoor";
import { entrance } from "./entrance";
import { skyDome } from "./grounds";
import { mountGuide, staffSpots, type StaffId } from "./guide";
import { loadPanorama } from "../interior/finishes";
import { buildYard } from "./yard";

function plaque(name: string, ages: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 224;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#fff6de";
  c.fillRect(0, 0, 768, 224);
  c.textAlign = "center";
  c.fillStyle = "#334e3c";
  c.font = "bold 60px Georgia, serif";
  c.fillText(name, 384, 94, 710);
  c.font = "46px system-ui";
  c.fillText(ages, 384, 173);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function hallway(space: Space, finishes: Finishes, approach = false) {
  const { wood, cloth } = finishes;
  const plant = housePlants(space, finishes);
  const { box, board, mesh, target, frame, cyl, block, contact } = space;
  const trim = "#fbf0d7",
    oak = "#af8055",
    green = "#92a68c";
  box(0, -0.07, 0, hallWidth * 2, 0.1, 17, oak);
  for (let i = 0; i < 24; i++) {
    const plank = box(
      ((i + 0.5) * 5.1) / 24 - hallWidth,
      -0.014,
      0,
      17,
      0.028,
      5.1 / 24 - 0.002,
      ["#ddba89", "#e3c195", "#edc994"][i % 3],
      wood,
    );
    plank.rotation.y = Math.PI / 2;
    const uv = plank.geometry.attributes.uv;
    for (let n = 0; n < uv.count; n++)
      uv.setXY(n, uv.getX(n) * 5.7 + i * 0.411, (uv.getY(n) + (i % 4)) / 4);
  }
  box(0, 0.008, 0, 1.66, 0.012, 15.3, "#aa7253", cloth);
  for (const s of [-1, 1]) {
    box(s * 0.74, 0.016, 0, 0.045, 0.009, 15.25, trim);
    box(s * 0.68, 0.016, 0, 0.016, 0.009, 15.25, trim);
    // The hinges swing away from the visitor. Leave a real opening at
    // each jamb so the leaf and the camera never pass through one another.
    let edge = threshold;
    const wallTo = (end: number) => {
      const mid = (edge + end) / 2,
        d = end - edge;
      box(s * (hallWidth + 0.087), 1.81, mid, 0.17, 3.62, d, trim);
      box(s * 2.52, 0.46, mid, 0.06, 0.92, d, green);
      for (const y of [0.08, 0.95])
        board(s * 2.47, y, mid, 0.1, 0.095, d, "#758c75");
    };
    for (const door of doors.filter((door) => door.x * s > 0).reverse()) {
      wallTo(door.z - 0.76);
      box(s * (hallWidth + 0.087), 2.99, door.z, 0.17, 1.26, 1.52, trim);
      edge = door.z + 0.76;
    }
    wallTo(8.5);
    // The northern pair already opens onto the rooms seen from the garden.
    // These shallow landings give the other four a view into a furnished room.
    box(s * 4.68, -0.042, 3.02, 4.14, 0.08, 11, "#deba8d", wood);
    box(s * 4.68, 3.51, 3.02, 4.14, 0.1, 11, trim);
    box(s * 6.74, 1.75, 3.02, 0.12, 3.5, 11, trim);
    for (const end of [2.1, 8.48])
      box(s * 4.68, 1.75, end, 4.14, 3.5, 0.1, trim);
    for (const z of [-0.45, 4.65]) {
      frame(
        s * 6.66,
        1.86,
        z,
        1.24,
        1.16,
        z > 0 ? "poppy" : "pines",
        (-s * Math.PI) / 2,
      );
      for (const h of [0.11, 0.5, 0.89])
        box(s * 6.32, h, z, 0.56, 0.05, 2.4, oak, wood);
      for (const side of [-1, 1])
        box(s * 6.32, 0.45, z + side * 1.17, 0.54, 0.88, 0.05, oak, wood);
      plant(s * 6.32, 0.92, z - 0.61, 1.17);
      for (let j = 0; j < 7; j++)
        box(
          s * 6.28,
          0.65,
          z + 0.11 * j,
          0.24,
          0.25,
          0.096,
          j % 3 ? green : oak,
        );
    }
    box(s * 1.72, 3.54, 0, 1.75, 0.15, 17, trim);
    box(s * 0.85, 3.56, 0, 0.12, 0.25, 17, oak, wood);
    for (const z of [-3.02, 2.1, 7.05]) {
      frame(
        s * 2.49,
        1.88,
        z,
        0.94,
        1.13,
        z < 0 ? "fern" : z > 5 ? "poppy" : "pines",
        (-s * Math.PI) / 2,
      );
      if (z > 6) continue;
      const x = s * 2.22;
      board(x, 0.46, z, 0.5, 0.08, 1.72, "#c9935f");
      for (const end of [-0.77, 0, 0.77])
        board(x, 0.21, z + end, 0.43, 0.42, 0.055);
      contact(x, 0, z, 1.05, 2.34);
      block(x, z, 0.53, 1.72);
      plant(s * 2.16, 0, z + 1.31, 1.45);
      block(x, z + 1.31, 0.45, 0.45);
    }
  }
  const handle = classroomHandles(space);
  for (const { age, x, z, name, ages } of doors) {
    const s = Math.sign(x);
    const hinge = new T.Group();
    hinge.position.set(s * 2.43, 0, z - 0.74);
    space.scene.add(hinge);
    const panel = (
      offset: number,
      y: number,
      dz: number,
      w: number,
      h: number,
      d: number,
      tint: string,
    ) => {
      box(
        -s * offset,
        y,
        0.74 + dz,
        w,
        h,
        d,
        tint,
        wood,
        0.008,
        hinge,
      ).castShadow = false;
    };
    const hit = target(age, x, 1.15, z, 0.2, 2.3, 1.38);
    hit.userData.hinge = hinge;
    hit.userData.swing = s;
    panel(0, 1.18, 0, 0.12, 2.36, 1.48, oak);
    panel(0.07, 0.51, 0, 0.04, 0.8, 1.18, roomTints[age]);
    panel(0.07, 1.68, 0, 0.04, 1.19, 1.18, roomTints[age]);

    for (const d of [-0.78, 0.78])
      board(s * 2.407, 1.22, z + d, 0.19, 2.44, 0.102, "#926442");
    board(s * 2.4, 2.43, z, 0.2, 0.13, 1.72, "#926442");
    const sign = mesh(
      new T.PlaneGeometry(1.13, 0.33),
      new T.MeshLambertMaterial({ map: plaque(name, ages) }),
      -s * 0.1,
      1.65,
      0.74,
      hinge,
    );
    sign.castShadow = false;
    sign.rotation.y = (-s * Math.PI) / 2;
    handle(hinge, s);
  }
  for (let z = -8.35; z < 8.5; z += 2.8) {
    box(0, 3.36, z, 5.1, 0.19, 0.18, oak, wood);
    if (Math.abs(z) < 7 && Math.abs(z % 5.6) < 1) {
      cyl(0, 3.1, z, 0.014, 0.014, 0.5, "#5a5140");
      cyl(0, 2.85, z, 0.13, 0.33, 0.32, "#e1ba7e", cloth);
      cyl(0, 2.694, z, 0.319, 0.319, 0.012, "#fff9e6");
    }
  }
  // Keep the paired leaves and the passage clear on both sides.
  box(0, 3.3, 8.42, 2.84, 0.64, 0.2, trim);
  for (const s of [-1, 1]) {
    box(2.07 * s, 1.81, 8.42, 1.3, 3.62, 0.2, trim);
    box(1.985 * s, 0.46, 8.29, 1.13, 0.92, 0.06, green);
    for (const y of [0.08, 0.95])
      board(1.985 * s, y, 8.263, 1.13, 0.095, 0.102, "#758c75");
    plant(2.03 * s, 0, 7.79, 1.72);
    block(2.03 * s, 7.79, 0.51, 0.51);
  }
  frontDoor(space, finishes, approach);
  for (const id of ["yard", "hallway"] as const)
    target(id, 0, 2.6, threshold, 3, 0.77, 0.15);
}

export function prepareCampus(
  scene: T.Scene,
  finishes: Finishes,
  redraw: () => void,
  approach: boolean,
  olivia: ReturnType<typeof mountGuide>,
) {
  const space = buildSpace(scene, finishes);
  hallway(space, finishes, approach);
  if (approach) {
    entrance(space, finishes);
    skyDome(space, finishes, 15);
    // Glimpse the garden through the hallway as the doors swing in.
    void loadPanorama(finishes).then(redraw);
    const garden = new T.PlaneGeometry(6.6, 3.8);
    const uv = garden.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        0.5 + (uv.getX(i) - 0.5) * 0.28,
        0.5 + (uv.getY(i) - 0.5) * 0.24,
      );
    space.mesh(
      garden,
      new T.MeshBasicMaterial({ map: finishes.outside() }),
      0,
      1.68,
      -9.5,
    ).castShadow = false;
  } else {
    buildYard(space, finishes, redraw);
    porch(space, finishes, redraw);
  }
  const irrigation = approach ? null : buildIrrigation(space, finishes);
  const people: StaffId[] = approach ? ["guide"] : ["clara"];
  let visitorSpot: (typeof space.obstacles)[number] | undefined;
  let visitorTarget: T.Mesh | undefined;
  const staff = people.map((id) => {
    const { x, z } = staffSpots[id];
    space.block(x, z, 0.6, 0.5);
    const target = space.target(id, x, 0.91, z, 0.64, 1.82, 0.48);
    if (id === "guide") {
      visitorSpot = space.obstacles.at(-1);
      visitorTarget = target;
      return olivia;
    }
    return mountGuide(scene, redraw, false, id);
  });
  space.finish(7);
  const atmosphere = campusLighting(scene, approach);
  return {
    hits: space.hits,
    obstacles: space.obstacles,
    staff,
    locateHost({ x, z }: { x: number; z: number }) {
      if (!visitorSpot || !visitorTarget) return;
      visitorTarget.position.set(x, 0.91, z);
      visitorSpot.minX = x - 0.48;
      visitorSpot.maxX = x + 0.48;
      visitorSpot.minZ = z - 0.43;
      visitorSpot.maxZ = z + 0.43;
    },
    irrigation,
    atmosphere,
  };
}
