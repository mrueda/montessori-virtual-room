import * as T from "three";
import { roomTints, type Space, type Finishes } from "../architecture";
import {
  classroomThreshold,
  classroomExit,
  type Destination,
} from "../school/layout";
import { classroomLeaves } from "../school/frontDoor";
import {
  landingSign,
  sidelight,
  sidelightWidth,
  stairs,
} from "../school/stairs";

// Only the part of the corridor visible from the classroom is built here.
function landing({ box, frame }: Space, { wood, cloth }: Finishes) {
  const cream = "#fffdf7";
  box(0, 1.76, 9.91, 8.4, 3.55, 0.16, cream);
  box(0, 0.46, 9.82, 8.4, 0.92, 0.055, "#517160");
  for (const y of [0.08, 0.95]) box(0, y, 9.79, 8.4, 0.1, 0.1, "#385746");
  box(0, -0.046, 7.35, 8.4, 0.09, 5.34, "#bd9371", wood);
  box(0, 0.004, 7.35, 8.4, 0.012, 1.66, "#8c402c", cloth);
  for (const s of [-1, 1]) {
    box(0, 0.012, 7.35 + s * 0.74, 8.4, 0.005, 0.041, cream);
    // Keep the corridor wall behind the classroom panelling at both corners.
    box(s * 4.18, 1.76, 7.4, 0.1, 3.54, 5.15, cream);
    frame(s * 2.35, 1.88, 9.78, 0.98, 1.13, s > 0 ? "fern" : "pines", Math.PI);
    box(0, 3.52, 7.35 + s * 1.72, 8.4, 0.12, 1.76, cream).castShadow = false;
    for (const x of [1.01, 3.88]) {
      box(s * x, 3.36, 7.35, 0.17, 0.19, 5.22, "#895634", wood);
    }
  }
}

export function classroomDoor(
  space: Space,
  finishes: Finishes,
  wall: T.Texture,
  age: Destination["age"],
) {
  const sage = roomTints[age];
  const { box, board, target, scene } = space;
  const leaf = classroomLeaves(space, finishes);
  const cream = "#fff4dd";
  // Break every layer of the wall at the same opening, including the skirting.
  let edge = -4.25;
  function wallSegment(end: number) {
    const x = (edge + end) / 2,
      w = end - edge;
    box(x, 1.75, 4.88, w, 3.5, 0.16, "#fffef9", wall);
    box(x, 0.428, 4.79, w, 0.856, 0.036, sage);
    const divisions = Math.ceil(w / 0.64);
    for (let i = 1; i < divisions; i++)
      box(edge + (w * i) / divisions, 0.41, 4.767, 0.038, 0.8, 0.04, sage);
    box(x, 0.07, 4.754, w, 0.14, 0.08, "#754d34");
    box(x, 0.865, 4.787, w, 0.06, 0.114, "#af7949");
  }
  const { id, x, hinge: side } = classroomExit(age);
  wallSegment(x - 0.76);
  edge = x + 0.76;
  box(x, 2.93, 4.88, 1.52, 1.14, 0.16, cream, wall);
  for (const s of [-1, 1])
    board(x + s * 0.78, 1.22, 4.793, 0.102, 2.44, 0.19, "#926442");
  board(x, 2.43, 4.793, 1.72, 0.13, 0.2, "#926442");
  board(x, 0.006, 4.788, 1.5, 0.012, 0.26, "#d9b786", 0.002);
  const hinge = new T.Group();
  hinge.position.set(x + side * 0.74, 0, classroomThreshold - 0.1);
  scene.add(hinge);
  leaf(hinge, side, sage, (-side * Math.PI) / 2);
  const hit = target(id, x, 1.15, 4.644, 1.38, 2.3, 0.12);
  hit.userData.hinge = hinge;
  hit.userData.swing = side;
  if (age === "12-18y") {
    const width = sidelightWidth + 0.07,
      center = edge + width / 2;
    edge += width;
    box(center, 2.93, 4.88, width, 1.14, 0.16, cream, wall);
    box(center, 0.432, 4.88, width, 0.864, 0.16, sage);
    box(center, 0.428, 4.79, width + 0.002, 0.856, 0.036, sage);
    box(edge, 0.41, 4.767, 0.038, 0.8, 0.04, sage);
    box(center, 0.071, 4.754, width, 0.14, 0.08, "#754d34");
    sidelight(space, finishes, x, true);
    landingSign(space, finishes, hinge);
    stairs(space, finishes, x, true);
    wallSegment(1.71);
    edge = 3.19;
    box(2.45, 2.93, 4.88, 1.48, 1.14, 0.16, cream, wall);
  } else landing(space, finishes);
  wallSegment(4.25);
}
