import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { grain, shade } from "../textures";
import { seatedGuide } from "./seatedGuide";

const { smoothstep, clamp, lerp } = T.MathUtils;
const radius = 0.058;

// Six cotton panels gathered at each pole. Indenting their edges lets the
// seams catch the light without loose threads or extra draw calls.
function clothBall() {
  const panels = [
    "#dc784f",
    "#fff2cc",
    "#427f79",
    "#e7ae4c",
    "#fff1d2",
    "#6487a2",
  ];
  const surface = new T.SphereGeometry(radius, 96, 42).toNonIndexed();
  const { position, uv } = surface.attributes;
  const colors = new Float32Array(position.count * 3);
  const tint = new T.Color();
  const v = new T.Vector3();
  for (let i = 0; i < position.count; i += 3) {
    const section = Math.floor(
      2 * (uv.getX(i) + uv.getX(i + 1) + uv.getX(i + 2)),
    );
    for (let j = i; j < i + 3; j++) {
      const seam = Math.abs(Math.sin(uv.getX(j) * 6 * Math.PI));
      const ring = Math.sin(uv.getY(j) * Math.PI);
      v.fromBufferAttribute(position, j);
      const dent = (1 - smoothstep(seam, 0, 0.42)) * 0.025 * ring;
      v.multiplyScalar(1 - dent);
      position.setXYZ(j, v.x, v.y, v.z);
      tint
        .set(panels[section])
        .multiplyScalar(1 - 13 * dent)
        .toArray(colors, j * 3);
    }
  }
  surface.setAttribute("color", new T.BufferAttribute(colors, 3));
  surface.computeVertexNormals();
  const weave = grain(true);
  const ball = new T.Mesh(
    surface,
    new T.MeshStandardMaterial({
      map: weave,
      bumpMap: weave,
      bumpScale: 0.00024,
      roughness: 0.96,
      vertexColors: true,
    }),
  );
  ball.name = "Soft cloth ball";
  ball.rotation.set(-0.49, 0.35, 0.61);
  return ball;
}

export function nidoLesson(gltf: GLTF, origin: T.Vector3, _wood: T.Texture) {
  const root = new T.Group();
  // The infant mat is 2.38 m deep. Work at its front edge, well clear of
  // the mobile suspended above the back half of the mat.
  root.position.copy(origin).z += 0.74;
  const reach = seatedGuide(gltf, root.position, "ball");
  const ball = clothBall();
  root.add(ball);
  const texture = shade();
  const floor = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  function shadow(
    x: number,
    z: number,
    width: number,
    depth: number,
    opacity: number,
  ) {
    const mark = new T.Mesh(
      floor,
      new T.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
    mark.position.set(x, 0.0002, z);
    mark.scale.set(width, 1, depth);
    root.add(mark);
    return mark;
  }
  shadow(0.035, -0.26, 0.92, 0.92, 0.58);
  for (const x of [-0.12, 0.19]) {
    shadow(x, -0.15, 0.26, 0.7, 0.86);
    shadow(x, -0.434, 0.23, 0.32, 0.66);
  }
  const contact = shadow(0, 0, 0.18, 0.15, 1);
  const home = new T.Vector3(-0.116, 0.164, -0.035);
  const from = new T.Vector3(-0.246, radius, 0.154);
  const to = new T.Vector3(-0.015, radius, 0.295);
  const hand = new T.Vector3(),
    focus = new T.Vector3(),
    touch = new T.Vector3();
  const duration = 14,
    split = 7;
  function pose(seconds: number) {
    const t = clamp(seconds, 0, duration);
    const lift = smoothstep(t, 2.52, 3.98) - smoothstep(t, 5.25, 6.82);
    const travel = smoothstep(t, 3.47, 5.77);
    const grip = smoothstep(t, 2.15, 2.52) - smoothstep(t, 7.04, 7.61);
    const approach = smoothstep(t, 0.48, 1.63);
    const away = smoothstep(t, 8.15, 10.48);
    ball.position.lerpVectors(from, to, travel);
    ball.position.y += lift * 0.117;
    ball.scale.set(1 + grip * 0.02, 1, 1 - grip * 0.084);
    contact.position.x = ball.position.x;
    contact.position.z = ball.position.z;
    contact.material.opacity = 1 - 0.92 * lift;
    touch.copy(ball.position);
    touch.y += 0.021;
    hand.lerpVectors(home, touch, approach);
    hand.y =
      lerp(home.y, touch.y + 0.066, approach) -
      0.066 * smoothstep(t, 1.51, 2.15) +
      0.079 * smoothstep(t, 7.55, 8.34);
    hand.lerp(home, away);
    hand.y += 0.076 * Math.sin(Math.PI * away);
    const wait = smoothstep(t, 10.47, 11.4);
    hand.y += 0.0025 * Math.sin(t * 2.7) * wait;
    focus.copy(ball.position);
    focus.z += wait * 0.085;
    reach(t, hand, grip, 0, focus, 1.17, {
      lean: 0.116 * approach * (1 - away),
    });
  }
  pose(0);
  return { root, pose, duration, split };
}
