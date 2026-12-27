import * as T from "three";
import type { Space, Finishes } from "../architecture";
import { exitDoors } from "../school/layout";
import { paint } from "../textures";

// The same view is visible through the glazing and through an open door.
// Only the part of the corridor visible from the classroom is built here.
function landing({ box, frame }: Space, { wood, cloth }: Finishes) {
  const cream = "#fff2d6";
  box(0, 1.76, 9.91, 8.4, 3.55, 0.16, cream);
  box(0, 0.46, 9.82, 8.4, 0.92, 0.055, "#94a88f");
  for (const y of [0.08, 0.95]) box(0, y, 9.79, 8.4, 0.1, 0.1, "#768976");
  box(0, -0.046, 7.35, 8.4, 0.09, 5.34, "#e5bf90", wood);
  box(0, 0.004, 7.35, 8.4, 0.012, 1.66, "#ab7353", cloth);
  for (const s of [-1, 1]) {
    box(0, 0.012, 7.35 + s * 0.74, 8.4, 0.005, 0.041, cream);
    box(s * 4.18, 1.76, 7.35, 0.1, 3.54, 5.25, cream);
    frame(s * 2.35, 1.88, 9.78, 0.98, 1.13, s > 0 ? "fern" : "pines", Math.PI);
    box(0, 3.52, 7.35 + s * 1.72, 8.4, 0.12, 1.76, cream).castShadow = false;
    for (const x of [1.01, 3.88]) {
      box(s * x, 3.36, 7.35, 0.17, 0.19, 5.22, "#af8055", wood);
    }
  }
}

function doorGlass() {
  return paint(192, 192, (c) => {
    const tint = c.createLinearGradient(0, 0, 124, 186);
    tint.addColorStop(0, "#cfecec53");
    tint.addColorStop(0.31, "#ecfbff61");
    tint.addColorStop(0.315, "#ffffff98");
    tint.addColorStop(0.42, "#ffffff8d");
    tint.addColorStop(0.425, "#f7ffff54");
    tint.addColorStop(1, "#e0e9ce48");
    c.fillStyle = tint;
    c.fillRect(0, 0, 192, 192);
  });
}

export function classroomDoors(
  space: Space,
  finishes: Finishes,
  wall: T.Texture,
  sage: string,
) {
  const { box, board, mesh, target, scene } = space;
  const { wood } = finishes;
  const cream = "#fff4dd";
  // Leave two openings through the wall, paint and skirting.
  let edge = -4.25;
  function wallSegment(end: number) {
    const x = (edge + end) / 2,
      w = end - edge;
    box(x, 1.75, 4.88, w, 3.5, 0.16, "#fffbf1", wall);
    box(x, 0.428, 4.79, w, 0.856, 0.036, sage);
    const divisions = Math.ceil(w / 0.64);
    for (let i = 1; i < divisions; i++)
      box(edge + (w * i) / divisions, 0.41, 4.767, 0.038, 0.8, 0.04, "#b2b99a");
    box(x, 0.07, 4.754, w, 0.14, 0.08, "#daddc2");
    box(x, 0.865, 4.787, w, 0.06, 0.114, "#c1c6a9");
  }
  const glass = new T.MeshBasicMaterial({
    map: finishes.texture(doorGlass),
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const brass = new T.MeshStandardMaterial({
    color: "#ddb169",
    metalness: 0.22,
    roughness: 0.43,
  });
  for (const { id, x } of exitDoors) {
    wallSegment(x - 0.58);
    edge = x + 0.58;
    box(x, 2.88, 4.88, 1.16, 1.24, 0.16, cream, wall);
    for (const s of [-1, 1]) {
      board(x + s * 0.624, 1.15, 4.793, 0.113, 2.3, 0.28, cream);
      board(x + s * 0.672, 1.15, 4.649, 0.028, 2.3, 0.035, "#c09962");
    }
    board(x, 2.3, 4.793, 1.38, 0.11, 0.286, cream);
    board(x, 2.368, 4.737, 1.433, 0.047, 0.203, "#b58d57");
    board(x, 0.006, 4.788, 1.2, 0.012, 0.26, "#d9b786", 0.002);
    const hinge = new T.Group();
    hinge.position.set(x - 0.58, 0, 4.7);
    scene.add(hinge);
    const hit = target(id, x, 1.14, 4.644, 1.19, 2.28, 0.12);
    hit.userData.hinge = hinge;
    hit.userData.swing = -1;

    // The jambs stay in the wall. Only the moving leaf and its hardware
    // are excluded from the static architecture batches.
    function rail(
      cx: number,
      y: number,
      w: number,
      h: number,
      z = 0,
      d = 0.064,
      tint = "#c59663",
    ) {
      const panel = box(cx, y, z, w, h, d, tint, wood, 0.004, hinge);
      panel.castShadow = false;
    }
    rail(0.58, 0.554, 1.15, 1.072);
    rail(0.58, 0.556, 0.896, 0.81, -0.038, 0.016, "#b58653");
    rail(0.58, 0.556, 0.838, 0.75, -0.047, 0.015, "#d3a676");
    for (const side of [0.066, 1.094]) rail(side, 1.61, 0.122, 1.04);
    rail(0.58, 2.182, 1.15, 0.106);
    rail(0.58, 1.61, 0.036, 1.04);
    rail(0.58, 1.61, 0.929, 0.036);
    mesh(
      new T.PlaneGeometry(0.946, 1.05),
      glass,
      0.58,
      1.61,
      0,
      hinge,
    ).castShadow = false;
    mesh(
      new T.BoxGeometry(0.091, 0.18, 0.022),
      brass,
      1.05,
      1,
      -0.046,
      hinge,
    ).castShadow = false;
    const axle = mesh(
      new T.CylinderGeometry(0.026, 0.026, 0.076, 12),
      brass,
      1.05,
      1,
      -0.086,
      hinge,
    );
    axle.rotation.x = Math.PI / 2;
    axle.castShadow = false;
    mesh(
      new T.BoxGeometry(0.187, 0.045, 0.045),
      brass,
      0.983,
      1,
      -0.126,
      hinge,
    ).castShadow = false;
  }
  wallSegment(4.25);
  landing(space, finishes);
}
