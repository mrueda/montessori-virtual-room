import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { tablets } from "../../src/activities/color-tablets/model";
import { seatedGuide } from "./seatedGuide";

const { smoothstep, lerp, clamp } = T.MathUtils;
const first = 1,
  interval = 4.4;
const rest = 0.0085;

// The mixed tablets fan out on the guide's side. Each is turned as it
// travels so both white ends line up with its partner on the visitor's side.
const spread = [
  [-0.232, -0.175, -0.12],
  [-0.149, -0.155, 0.07],
  [-0.065, -0.183, 0.28],
  [0.017, -0.153, 0.39],
  [0.101, -0.174, 0.53],
  [0.187, -0.149, 0.66],
];
const order = [0, 3, 2, 5, 1, 4];
const slots = [0, 3, 1, 5, 2, 4];

export function colorPairs(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const root = new T.Group();
  root.position.copy(origin);
  const reach = seatedGuide(gltf, origin, "tablet");
  const middle = new RoundedBoxGeometry(0.05, 0.01, 0.068, 2, 0.0014);
  const edge = new RoundedBoxGeometry(0.053, 0.017, 0.009, 2, 0.0018);
  const white = new T.MeshStandardMaterial({
    color: "#fffbed",
    map: wood,
    roughness: 0.72,
  });
  const pieces = order.map((id, i) => {
    const { color, hex } = tablets[id];
    const group = new T.Group();
    group.name = color + " tablet " + ((i % 2) + 1);
    root.add(group);
    const paint = new T.MeshStandardMaterial({ color: hex, roughness: 0.77 });
    group.add(new T.Mesh(middle, paint));
    for (const sign of [-1, 1]) {
      const end = new T.Mesh(edge, white);
      end.position.z = 0.036 * sign;
      group.add(end);
    }
    const [x, z, yaw] = spread[slots[i]];
    const from = new T.Vector3(x, rest, z);
    const pair = Math.floor(i / 2) - 1;
    const to = new T.Vector3(
      pair * 0.148 - 0.02 + ((i % 2) - 0.5) * 0.056,
      rest,
      0.004,
    );
    return { group, from, to, yaw, start: first + interval * i };
  });
  const hand = new T.Vector3();
  const focus = new T.Vector3();
  const home = new T.Vector3(-0.25, 0.076, -0.217);
  const away = new T.Vector3(-0.241, 0.009, -0.205);
  const duration = 29;
  function pose(seconds: number) {
    const t = clamp(seconds, 0, duration);
    const active = clamp(
      Math.floor((t - first) / interval),
      0,
      pieces.length - 1,
    );
    for (const piece of pieces) {
      const step = t - piece.start;
      const across = smoothstep(step, 1.77, 2.77);
      const lift = smoothstep(step, 1.32, 1.92) - smoothstep(step, 2.64, 3.21);
      piece.group.position.lerpVectors(piece.from, piece.to, across);
      piece.group.position.y += lift * 0.073;
      piece.group.rotation.y = piece.yaw * (1 - across);
    }
    const piece = pieces[active];
    const step = t - piece.start;
    const move = smoothstep(step, 0, 0.81);
    const release = smoothstep(step, 3.5, 4.14);
    const close = smoothstep(step, 1.08, 1.31) - smoothstep(step, 3.23, 3.48);
    const previous = pieces[active - 1];
    // Evaluate the hand from the same clock as the tablets, including
    // motion between picks. Scrubbing never relies on the preceding frame.
    hand.lerpVectors(previous?.to ?? home, piece.group.position, move);
    const hover = 1 - smoothstep(step, 0.59, 1.07) + release;
    hand.y = piece.group.position.y + 0.068 * hover;
    let yaw = lerp(previous ? 0 : -0.12, piece.group.rotation.y, move);
    // Look ahead to the next pickup, then compare the finished pairs.
    focus.lerpVectors(
      previous?.to ?? piece.from,
      piece.group.position,
      smoothstep(step, 0, 0.4),
    );
    if (active === pieces.length - 1) {
      const withdraw = smoothstep(step, 4.08, 5.25);
      hand.lerp(away, withdraw);
      yaw = lerp(yaw, -0.12, withdraw);
      focus.lerp(pieces[2].to, smoothstep(step, 4.1, 5.7));
    }
    reach(t, hand, close, yaw, focus);
  }
  pose(0);
  return { root, duration, pose, split: 9.8 };
}
