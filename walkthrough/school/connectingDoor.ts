import { schoolFloor } from "../architecture";
import * as T from "three";
import type { Space, Finishes } from "../architecture";
import { paint } from "../textures";
import { classroomLeaves } from "./frontDoor";

export function connectingDoor(
  space: Space,
  finishes: Finishes,
  inside: boolean,
) {
  const { scene, box, target, mesh } = space;
  const frame = new T.Group();
  frame.position.set(inside ? 2.45 : 2.72, inside ? 0 : 4, inside ? 4.7 : -5.7);
  frame.rotation.y = inside ? -Math.PI / 2 : 0;
  scene.add(frame);
  const hinge = new T.Group();
  hinge.position.z = -0.74;
  frame.add(hinge);
  classroomLeaves(space, finishes)(hinge, 1, "#396358");
  for (const side of [-1, 1])
    box(
      0.08,
      1.22,
      side * 0.79,
      0.42,
      2.44,
      0.12,
      "#385746",
      finishes.wood,
      0,
      frame,
    );
  box(0.08, 2.42, 0, 0.42, 0.14, 1.72, "#385746", finishes.wood, 0, frame);
  const map = paint(768, 158, (c) => {
    c.fillStyle = "#234e42";
    c.fillRect(0, 0, 768, 158);
    c.strokeStyle = "#debd80";
    c.lineWidth = 5;
    c.strokeRect(8, 8, 752, 142);
    c.font = "bold 66px Georgia";
    c.textAlign = "center";
    c.fillStyle = "#fff4dd";
    c.fillText(
      inside ? "Upstairs hallway" : "Adolescent Community",
      384,
      101,
      716,
    );
  });
  const plaque = mesh(
    new T.PlaneGeometry(1.15, 0.25),
    new T.MeshBasicMaterial({ map }),
    -0.1,
    1.65,
    0.74,
    hinge,
  );
  plaque.rotation.y = -Math.PI / 2;
  const hit = target(
    "upper-link",
    inside ? 2.45 : 2.58,
    inside ? 1.18 : 5.18,
    inside ? 4.56 : -5.7,
    inside ? 1.48 : 0.16,
    2.36,
    inside ? 0.16 : 1.48,
  );
  hit.userData.hinge = hinge;
  hit.userData.swing = 1;
  // Short landing visible behind the swinging leaf during the scene change.
  if (inside) schoolFloor(box, finishes.wood, 0.75, 4.15, 4.8, 8.1);
  else schoolFloor(box, finishes.wood, 2.95, 6.15, -7.4, -4, 4);
  box(3.35, 1.8, 0, 0.12, 3.6, 3.4, "#f4e8cf", undefined, 0, frame);
  box(3.26, 0.45, 0, 0.1, 0.9, 3.4, "#547567", undefined, 0, frame);
  for (const side of [-1, 1])
    box(1.8, 1.8, side * 1.65, 3.2, 3.6, 0.12, "#f4e8cf", undefined, 0, frame);
}
