import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import {
  shapes,
  type PuzzleShape,
} from "../../src/activities/shape-puzzle/model";
import { insetLesson } from "./insetLesson";
import { shapeColors } from "../../src/content/materialColors";

function outline(path: T.Path, shape: PuzzleShape, x = 0, gap = 0) {
  if (shape === "circle") path.absarc(x, 0, 0.053 + gap, 0, Math.PI * 2, true);
  else if (shape === "square") {
    const r = 0.048 + gap;
    path.moveTo(x - r, -r);
    path.lineTo(x - r, r);
    path.lineTo(x + r, r);
    path.lineTo(x + r, -r);
  } else {
    const h = 0.033 + gap;
    path.moveTo(x, 2 * h);
    path.lineTo(x + Math.sqrt(3) * h, -h);
    path.lineTo(x - Math.sqrt(3) * h, -h);
  }
  path.closePath();
}

export function shapeLesson(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const { frame, insert, seat, transfer, animate } = insetLesson(
    gltf,
    origin,
    wood,
    false,
  );
  const x = -0.018,
    z = -0.123;
  const holes = shapes.map((name, i) => {
    const dx = (i - 1) * 0.154;
    const socket = new T.Path(),
      piece = new T.Shape();
    outline(socket, name, dx, 0.003);
    outline(piece, name);
    const form = insert(
      name,
      piece,
      shapeColors[name],
      [0, 0],
      seat(x + dx, z),
    );
    transfer(form, seat(x + dx, 0.044, true), 1 + 4 * i, 15 + 4 * i);
    return socket;
  });
  frame([x, z], 0.47, 0.169, holes);
  return animate(29, 14);
}
