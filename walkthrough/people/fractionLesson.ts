import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { insetLesson, type Spot } from "./insetLesson";

const radius = 0.082;
const left = -0.123,
  right = 0.084,
  z = -0.124;

export function fractionLesson(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const { frame, insert, seat, transfer, animate } = insetLesson(
    gltf,
    origin,
    wood,
    true,
  );
  // Both circles have the same radius. Their near semicircles have the same
  // outline, so neither fourth needs to rotate to take the half's place.
  for (const [x, count] of [
    [left, 2],
    [right, 4],
  ]) {
    const hole = new T.Path();
    hole.absarc(0, 0, radius + 0.002, 0, Math.PI * 2, true);
    frame([x, z], 0.195, 0.195, [hole]);
    for (let i = 0; i < count; i++) {
      const arc = new T.Shape(),
        a = (i * 2 * Math.PI) / count,
        b = ((i + 1) * 2 * Math.PI) / count;
      const middle = (a + b) / 2;
      const gap = 0.00087 / Math.sin(Math.PI / count);
      const u = Math.cos(middle),
        v = Math.sin(middle);
      arc.moveTo(gap * u, -gap * v);
      const delta = Math.asin(0.00087 / radius);
      arc.lineTo(radius * Math.cos(a + delta), -radius * Math.sin(a + delta));
      arc.absarc(0, 0, radius, -a - delta, -b + delta, true);
      arc.closePath();
      const grip: Spot = [0.046 * u, 0.046 * v];
      const piece = insert(
        (count === 2 ? "Half " : "Fourth ") + (i + 1),
        arc,
        "#dc2826",
        grip,
        seat(x + grip[0], z + grip[1]),
      );
      if (count === 2 && i === 0) transfer(piece, seat(x, 0.044, true), 1, 26);
      if (count === 4 && i < 2)
        transfer(
          piece,
          seat(left + grip[0], z + grip[1]),
          6 + 5 * i,
          22 - 4 * i,
        );
    }
  }
  return animate(32, 16);
}
