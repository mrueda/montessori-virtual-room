import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Space, Finishes } from "../architecture";

// Keep the woven mat separate from the static floor. The animation can
// scale it from the leading edge without stretching the room or markers.
export function workRug(space: Space, finishes: Finishes, center: T.Vector3) {
  const { mesh, block, rand, scene } = space;
  const rug = new T.Group();
  scene.add(rug);
  rug.position.set(center.x - 1.06, 0, center.z);
  block(center.x, center.z, 2.12, 1.35);
  const weave = new T.MeshLambertMaterial({
    color: "#f6ead0",
    map: finishes.cloth,
  });
  mesh(
    new RoundedBoxGeometry(2.12, 0.022, 1.35, 1, 0.009),
    weave,
    1.06,
    0.011,
    0,
    rug,
  );
  const stripes: T.BufferGeometry[] = [],
    fringe: T.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    for (const offset of [0.025, 0.05, 0.072]) {
      stripes.push(
        new T.BoxGeometry(
          offset === 0.05 ? 0.019 : 0.005,
          0.001,
          1.347,
        ).translate(1.06 + s * (1.06 - offset), 0.0226, 0),
      );
    }
    for (let i = 0; i < 84; i++) {
      fringe.push(
        new T.BoxGeometry(0.026 + rand() * 0.02, 0.007, 0.012).translate(
          1.06 + s * 1.067,
          0.006,
          -0.665 + i * 0.016,
        ),
      );
    }
  }
  mesh(
    mergeGeometries(stripes),
    new T.MeshLambertMaterial({ color: "#839682", map: finishes.cloth }),
    0,
    0,
    0,
    rug,
  );
  mesh(
    mergeGeometries(fringe),
    new T.MeshLambertMaterial({ color: "#e1d4b8" }),
    0,
    0,
    0,
    rug,
  );
  return rug;
}
