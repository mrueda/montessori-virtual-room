import { artsWing } from "./artsWing";
import * as T from "three";
import {
  buildSpace,
  schoolFloor,
  roomTints,
  type Space,
  type Finishes,
} from "../architecture";
import { doors, threshold, hallWidth } from "./layout";
import { buildIrrigation } from "./irrigation";
import { campusLighting } from "./atmosphere";
import { housePlants } from "../interior/plant";
import { porch } from "./porch";
import { classroomLeaves, frontDoor } from "./frontDoor";
import { entrance } from "./entrance";
import { skyDome } from "./grounds";
import { type mountGuide, guideSpot } from "./guide";
import { loadPanorama } from "../interior/finishes";
import { planting } from "./planting";
import { buildYard } from "./yard";
import { sidelight, sidelightWidth, stairs } from "./stairs";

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
  c.fillText(ages, 384, 173, 710);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function hallway(space: Space, finishes: Finishes, approach = false) {
  const { wood, cloth } = finishes;
  const plant = housePlants(space, finishes);
  const { box, board, mesh, target, frame, cyl, block, contact } = space;
  const trim = "#fffdf7",
    oak = "#895634",
    green = "#517160";
  box(0, 3.53, 0, 5.14, 0.16, 17, trim);
  box(0, -0.07, 0, hallWidth * 2, 0.1, 17, oak);
  schoolFloor(box, wood, -hallWidth, hallWidth, -8.5, 8.5);
  box(0, 0.008, 0, 1.66, 0.012, 15.3, "#8c402c", cloth);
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
        board(s * 2.47, y, mid, 0.1, 0.095, d, "#385746");
    };
    for (const door of doors.filter((door) => door.x * s > 0).reverse()) {
      if (!approach && s < 0 && door.age === "3-6y") {
        wallTo(-4.05);
        box(-2.637, 3.1, -3.1, 0.17, 1.04, 1.9, trim);
        edge = -2.15;
      }
      wallTo(door.z - 0.76);
      box(s * (hallWidth + 0.087), 2.99, door.z, 0.17, 1.26, 1.52, trim);
      edge = door.z + 0.76;
      if (door.age === "12-18y") {
        const width = sidelightWidth + 0.07,
          mid = edge + width / 2;
        box(hallWidth + 0.087, 2.99, mid, 0.17, 1.26, width, trim);
        box(hallWidth + 0.057, 0.43, mid, 0.24, 0.86, width, green);
        board(2.47, 0.08, mid, 0.1, 0.095, width, "#385746");
        sidelight(space, finishes, door.z, false);
        stairs(space, finishes, door.z, false);
        edge += width;
      }
    }
    wallTo(8.5);
    // The northern pair already opens onto the rooms seen from the garden.
    // These shallow landings give the other four a view into a furnished room.
    schoolFloor(box, wood, s * 4.68 - 2.13, s * 4.68 + 2.13, -2.5, 8.52);
    box(s * 4.68, 3.51, 3.22, 4.14, 0.1, 10.6, trim);
    box(
      s * 6.74,
      1.75,
      s < 0 ? 3.22 : 3.02,
      0.12,
      3.5,
      s < 0 ? 10.6 : 11,
      trim,
    );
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
    box(s * 0.85, 3.56, 0, 0.12, 0.25, 17, oak, wood);
    for (const z of [-3.02, 2.1, 7.05]) {
      if (!approach && s < 0 && z < 0) continue;
      const art =
        s < 0
          ? z < 0
            ? "poppy"
            : z > 5
              ? "fern"
              : "pines"
          : z < 0
            ? "pines"
            : z > 5
              ? "poppy"
              : "fern";
      const angle = (-s * Math.PI) / 2;
      if (s > 0 && z > 0 && z < 5) {
        frame(2.49, 1.65, z - 0.38, 0.55, 0.7, "poppy", angle);
        frame(2.49, 1.65, z + 0.38, 0.55, 0.7, "fern", angle);
      } else frame(s * 2.49, 1.8, z, 0.94, 1.13, art, angle);
      if (z > 6) continue;
      const x = s * 2.22;
      const shelf = s > 0 && z > 0;
      const height = shelf ? 0.81 : 0.46;
      board(x, height, z, 0.5, 0.068, 1.72, "#b47f50");
      for (const end of [-0.77, 0, 0.77])
        board(x, (height - 0.034) / 2, z + end, 0.43, height - 0.034, 0.055);
      if (shelf) {
        for (const y of [0.1, 0.45]) board(x, y, z, 0.42, 0.04, 1.54);
        const jackets = ["#2d5556", "#963928", "#c98428", "#60612d", "#29405a"];
        for (let i = 0; i < 9; i++) {
          const h = 0.2 + ((i * 3) % 5) * 0.021;
          box(
            x,
            0.47 + h / 2,
            z + 0.11 + i * 0.068,
            0.295,
            h,
            0.064,
            jackets[i % 5],
          );
          box(
            x - 0.149,
            0.5,
            z + 0.11 + i * 0.068,
            0.006,
            0.02,
            0.062,
            "#d4a961",
          );
        }
        for (const y of [0.12, 0.47]) {
          box(x, y + 0.105, z - 0.39, 0.37, 0.21, 0.56, "#c08c4b", cloth, 0.02);
          box(
            x - 0.18,
            y + 0.158,
            z - 0.39,
            0.03,
            0.046,
            0.16,
            "#684734",
            undefined,
            0.02,
          );
        }
        plant(x, 0.844, z + 0.54, 0.89, "#506653");
      } else {
        const offset = s < 0 && z < 0 ? -1.31 : 1.31;
        plant(
          s * 2.16,
          0,
          z + offset,
          s < 0 ? 1.5 : 1.18,
          s < 0 ? "#ae5939" : "#c29965",
        );
        block(x, z + offset, 0.45, 0.45);
      }
      contact(x, 0, z, 1.05, 2.34);
      block(x, z, 0.53, 1.72);
    }
  }
  const leaf = classroomLeaves(space, finishes);
  for (const { age, x, z, name, ages } of doors) {
    const s = Math.sign(x);
    const hinge = new T.Group();
    hinge.position.set(s * 2.43, 0, z - 0.74);
    space.scene.add(hinge);
    const hit = target(age, x, 1.15, z, 0.2, 2.3, 1.38);
    hit.userData.hinge = hinge;
    hit.userData.swing = s;
    leaf(hinge, s, roomTints[age]);
    for (const d of [-0.78, 0.78])
      board(s * 2.52, 1.22, z + d, 0.42, 2.44, 0.118, "#926442");
    board(s * 2.515, 2.43, z, 0.44, 0.15, 1.72, "#926442");
    const sign = mesh(
      new T.PlaneGeometry(1.13, 0.33),
      new T.MeshLambertMaterial({
        map: plaque(name, age === "12-18y" ? "↑ Upstairs · " + ages : ages),
      }),
      -s * 0.1,
      1.65,
      0.74,
      hinge,
    );
    sign.castShadow = false;
    sign.rotation.y = (-s * Math.PI) / 2;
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
      board(1.985 * s, y, 8.263, 1.13, 0.095, 0.102, "#385746");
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
  hostGuide: ReturnType<typeof mountGuide>,
) {
  const space = buildSpace(scene, finishes);
  hallway(space, finishes, approach);
  let yard = null;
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
    artsWing(space, finishes, redraw);
    yard = buildYard(space, finishes, redraw);
    porch(space, finishes, redraw);
  }
  const gardenBed = approach ? null : planting(space, finishes);
  const irrigation = approach ? null : buildIrrigation(space, finishes);
  // Only Clara stands outside. A classroom teacher belongs to that
  // classroom, even when the hallway and the yard share the same scene.
  const staff = approach ? [hostGuide] : [];
  let visitorSpot: (typeof space.obstacles)[number] | undefined;
  let visitorTarget: T.Mesh | undefined;
  if (approach) {
    const { x, z } = guideSpot;
    space.block(x, z, 0.6, 0.5);
    visitorSpot = space.obstacles.at(-1);
    visitorTarget = space.target("guide", x, 0.91, z, 0.64, 1.82, 0.48);
  }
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
    rabbits: yard?.rabbits,
    food: yard?.food,
    house: yard?.house,
    gardenBed,
    atmosphere,
  };
}
