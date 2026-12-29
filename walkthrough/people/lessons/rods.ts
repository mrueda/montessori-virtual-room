import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import {
  initialState,
  sequenceSizes,
} from "../../../src/activities/ordered-sequence/model";
import { rodColors } from "../../../src/content/materialColors";
import { block, finish, group, v } from "./objects";
import { carries, ease, hold, stage } from "./motion";

type Series = "red" | "number" | "stair";
// The long rods and prisms use scaled sets so the complete comparison
// stays on the mat. Keep their ratios, and both hands on the longer rods.
function arrange(
  gltf: GLTF,
  origin: T.Vector3,
  wood: T.Texture,
  series: Series,
) {
  const stair = series === "stair",
    number = series === "number";
  const { root, animate, home, shadow } = stage(gltf, origin, true);
  shadow(0.83, 0.87, 0, 0.56)(v(0, 0, -0.239));
  const order = number ? [3, 2, 1] : [...sequenceSizes].reverse();
  const loose = number ? [2, 3, 1] : initialState().loose;
  const colors = rodColors.map((c) => finish(c, wood, 0.49));
  const brown = finish("#86432a", wood, 0.52);
  const move = carries(home);
  const depth = (n: number) => (stair ? n * 0.0044 : number ? 0.026 : 0.012);
  const row = (sequence: number[], i: number, placed: boolean) => {
    if (number) return 0.11 + 0.078 * i;
    if (!stair) return 0.061 + 0.026 * i;
    const before = sequence.slice(0, i).reduce((sum, n) => sum + depth(n), 0);
    return (
      0.077 + before + depth(sequence[i]) / 2 + i * (placed ? 0.0004 : 0.003)
    );
  };
  const split = number ? 10.3 : 8.5;
  order.forEach((size, i) => {
    const step = loose.indexOf(size),
      d = depth(size);
    const length = stair ? 0.134 : size * (number ? 0.1 : 0.035);
    const name = stair ? "Prism " : number ? "Number rod " : "Red rod ";
    const part = group(
      root,
      name + size,
      v(
        number ? -0.187 : stair ? -0.123 : -0.19,
        d / 2,
        row(loose, step, false),
      ),
    );
    if (number) {
      for (let j = 0; j < size; j++)
        block(
          part,
          0.1,
          d,
          d,
          colors[j % 2],
          v(-length / 2 + 0.05 + 0.1 * j),
          0.0006,
        );
    } else
      block(
        part,
        length,
        d,
        d,
        stair ? brown : colors[0],
        v(),
        Math.min(0.0008, d * 0.07),
      );
    const target = v(
      stair ? 0.1 : 0.018 + length / 2,
      d / 2,
      row(order, i, true),
    );
    const both = number ? size > 1 : stair ? false : size >= 5;
    const grasp = both ? length * 0.31 : 0;
    const span = T.MathUtils.clamp((d - 0.014) / 0.066, 0, 0.6);
    const height = Math.max(0.006, d * 0.21);
    const seconds = number ? 3.16 : i < 2 ? 3.81 : 2.81 + (i % 3) * 0.065;
    const start = number
      ? 0.21 + i * 3.23
      : i < 2
        ? 0.12 + 3.89 * i
        : split + 0.13 + (i - 2) * 2.98;
    move.add({
      object: part,
      to: target,
      start,
      seconds,
      offset: v(-grasp, height, 0),
      support: both ? v(grasp, height, 0) : undefined,
      span,
      lift: 0.074 + (0.016 * size) / 10,
      side: 0.009,
      shadow: shadow(length * 1.52, Math.max(d * 1.7, 0.025)),
      move(s, hand) {
        // Shift the torso over the planted knees before taking the load.
        const use = hold(s, 0, 0.16, 0.82, 1);
        hand.sway = -0.24 * hand.at.x * use;
        hand.lean =
          (0.036 +
            0.14 * ease(hand.at.z, 0.19, 0.36) +
            (both ? 0.148 * ease(-hand.at.x, 0.04, 0.22) : 0)) *
          use;
        if (!both) hand.yaw = 0.36 * ease(hand.at.x, -0.18, 0.16) * use;
      },
    });
  });
  const point = v();
  return animate(split, number ? 19.1 : 33.9, (t) => {
    const hand = move.sample(t);
    if (!number || t < split) return hand;
    const s = t - split;
    // In the English recording the counted syllables start at 3.47,
    // 4.03 and 4.31 seconds. Lift the fingertip between each contact.
    const use = hold(s, 0.14, 2.52, 6.45, 8.35);
    const count = ease(s, 3.69, 4.03) + ease(s, 4.1, 4.39);
    const tap =
      hold(s, 3.06, 3.47, 3.66, 3.86) +
      hold(s, 3.86, 4.03, 4.09, 4.25) +
      hold(s, 4.25, 4.39, 4.62, 4.9);
    point.set(0.068 + count * 0.1, 0.027 + 0.026 * (1 - tap), 0.11);
    point.x -= 0.2 * hold(s, 4.96, 5.48, 5.57, 6.31);
    hand.at.copy(home).lerp(point, use);
    hand.grip = use;
    hand.focus = point;
    hand.span = 0;
    hand.right = { point: use };
    hand.yaw = 0.24 * use;
    return hand;
  });
}
export const redRods = (g: GLTF, origin: T.Vector3, wood: T.Texture) =>
  arrange(g, origin, wood, "red");
export const broadStair = (g: GLTF, origin: T.Vector3, wood: T.Texture) =>
  arrange(g, origin, wood, "stair");
export const numberRods = (g: GLTF, origin: T.Vector3, wood: T.Texture) =>
  arrange(g, origin, wood, "number");
