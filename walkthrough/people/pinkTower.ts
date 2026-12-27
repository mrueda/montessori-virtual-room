import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { shade } from "../textures";
import { seatedGuide } from "./seatedGuide";

const { smoothstep, clamp, lerp } = T.MathUtils;
const first = 1,
  interval = 4.5;
const site = new T.Vector3(0.16, 0, 0.19);
// Deliberately mixed: every cube is visible, separated from its neighbours
// and close enough for a seated adult to reach without shifting the mat.
const loose = [
  [-0.1, 0.297],
  [-0.265, 0.168],
  [0.03, 0.21],
  [-0.203, 0.313],
  [-0.09, 0.152],
  [-0.18, 0.215],
  [0.018, 0.295],
  [-0.243, 0.247],
  [-0.25, 0.098],
  [-0.163, 0.126],
];

export function pinkTower(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const root = new T.Group();
  root.position.copy(origin);
  const reach = seatedGuide(gltf, origin, "cube");
  const paint = new T.MeshStandardMaterial({
    color: "#f081a5",
    roughness: 0.64,
    map: wood,
  });
  const texture = shade();
  const floor = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  function shadow(
    x: number,
    z: number,
    width: number,
    depth: number,
    opacity = 1,
  ) {
    const contact = new T.Mesh(
      floor,
      new T.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
    contact.position.set(x, 0.00018, z);
    contact.scale.set(width, 1, depth);
    root.add(contact);
    return contact;
  }
  shadow(0.03, -0.28, 1.29, 0.7, 0.61);
  shadow(0.03, -0.348, 0.55, 0.44, 0.89);
  shadow(0, -0.091, 0.94, 0.33, 0.79);
  shadow(0.09, -0.07, 0.42, 0.18, 0.7);
  shadow(-0.14, -0.28, 0.57, 0.17, 0.76).rotation.y = 0.52;
  shadow(0.23, -0.28, 0.57, 0.17, 0.76).rotation.y = -0.52;
  for (const x of [-0.395, 0.475]) shadow(x, -0.151, 0.28, 0.26, 0.88);
  let base = 0;
  const cubes = loose.map(([x, z], i) => {
    const side = (10 - i) * 0.01;
    const mesh = new T.Mesh(
      new RoundedBoxGeometry(
        side,
        side,
        side,
        2,
        Math.min(0.0011, side * 0.046),
      ),
      paint,
    );
    mesh.name = "Pink cube " + (10 - i);
    root.add(mesh);
    const from = new T.Vector3(x, side / 2, z);
    const to = site.clone().setY(base + side / 2);
    base += side;
    const drop = shadow(x, z, side * 2.35, side * 2.35);
    // Oppose thumb and fingers near the upper rim. The smallest cube
    // fits between two fingertips, the broadest fills the whole hand.
    const span = (side - 0.014) / 0.065;
    const contact = new T.Vector3(
      -0.007 * (1 - smoothstep(side, 0.01, 0.04)),
      side / 2 - Math.min(side * 0.28, 0.01),
      0,
    );
    const stop = to
      .clone()
      .add(contact)
      .add(new T.Vector3(0, 0.068, 0));
    return {
      mesh,
      drop,
      from,
      to,
      side,
      contact,
      stop,
      span,
      start: first + i * interval,
    };
  });
  const home = new T.Vector3(-0.29, 0.155, -0.012);
  const hand = new T.Vector3(),
    focus = new T.Vector3(),
    target = new T.Vector3();
  const duration = 48,
    split = first + interval * 3;
  function pose(seconds: number) {
    const t = clamp(seconds, 0, duration);
    for (const { mesh, drop, from, to, side, start } of cubes) {
      const dt = t - start;
      const travel = smoothstep(dt, 2.24, 3.32);
      const high = Math.max(0.157 + side / 2, to.y + 0.052);
      mesh.position.lerpVectors(from, to, travel);
      mesh.position.y =
        lerp(from.y, high, smoothstep(dt, 1.43, 2.44)) -
        (high - to.y) * smoothstep(dt, 3.21, 3.8);
      drop.position.x = mesh.position.x;
      drop.position.z = mesh.position.z;
      drop.material.opacity =
        1 - smoothstep(mesh.position.y, side / 2, side / 2 + 0.116);
      drop.visible = drop.material.opacity > 0.001;
    }
    const idx = clamp(Math.floor((t - first) / interval), 0, 9);
    const cube = cubes[idx],
      previous = cubes[idx - 1];
    const dt = t - cube.start;
    const shift = smoothstep(dt, 0, 0.97);
    const close = smoothstep(dt, 1.19, 1.43) - smoothstep(dt, 3.8, 4.04);
    const lift = smoothstep(dt, 4.04, interval);
    target.copy(cube.mesh.position).add(cube.contact);
    hand.lerpVectors(previous?.stop ?? home, target, shift);
    hand.y =
      lerp(
        previous?.stop.y ?? home.y,
        target.y + 0.066,
        smoothstep(dt, 0.27, 1.04),
      ) -
      0.066 * smoothstep(dt, 0.99, 1.19) +
      0.068 * lift;
    const span = lerp(previous?.span ?? cube.span, cube.span, shift);
    focus.lerpVectors(
      previous?.to ?? cube.from,
      cube.mesh.position,
      smoothstep(dt, 0, 0.65),
    );
    if (idx === cubes.length - 1) {
      const away = smoothstep(dt, interval, interval + 1.6);
      hand.lerp(home, away);
      hand.y += Math.sin(Math.PI * away) * 0.14;
      focus.lerp(
        target.copy(site).setY(0.28),
        smoothstep(dt, interval, interval + 1.35),
      );
    }
    hand.y += 0.004 * (1 - close);
    reach(t, hand, close, 0, focus, span);
  }
  pose(0);
  return { root, pose, duration, split };
}
