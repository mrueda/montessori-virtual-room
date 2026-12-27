import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { shade } from "../textures";
import { seatedGuide } from "./seatedGuide";

const { smoothstep, clamp, lerp } = T.MathUtils;
const base = 0.006;
const parked = new T.Vector3(-0.253, 0.078, -0.215);

// Plan coordinates have positive z towards the visitor. The knob centre is
// the moving origin so a sector can be lifted by an off-centre handle.
export type Spot = [x: number, z: number];
export function insetLesson(
  gltf: GLTF,
  origin: T.Vector3,
  wood: T.Texture,
  metal: boolean,
) {
  const reach = seatedGuide(gltf, origin, "knob");
  const root = new T.Group();
  root.position.copy(origin);
  const knob = new T.SphereGeometry(0.009, 24, 16);
  const stem = new T.CylinderGeometry(0.004, 0.005, 0.016, 18);
  const brass = new T.MeshStandardMaterial({
    color: "#dfad5d",
    roughness: 0.35,
    metalness: 0.36,
  });
  const honey = new T.MeshStandardMaterial({ color: "#e5aa6b", map: wood });
  const foot = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const soft = shade();
  function shadow(x: number, z: number, width: number, depth: number) {
    const obj = new T.Mesh(
      foot,
      new T.MeshBasicMaterial({
        map: soft,
        transparent: true,
        depthWrite: false,
      }),
    );
    obj.position.set(x, 0.00015, z);
    obj.scale.set(width, 1, depth);
    root.add(obj);
    return obj;
  }
  function surface(
    shape: T.Shape,
    height: number,
    tint: string,
    bevel: number,
  ) {
    const geo = new T.ExtrudeGeometry(shape, {
      depth: height - 2 * bevel,
      bevelSegments: 2,
      bevelSize: bevel,
      bevelThickness: bevel,
      curveSegments: 32,
    })
      .rotateX(-Math.PI / 2)
      .translate(0, bevel, 0);
    const { position, uv } = geo.attributes;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        0.5 + position.getX(i) * 2.1,
        0.5 + (position.getZ(i) + position.getY(i)) * 4,
      );
    }
    return new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        color: tint,
        map: metal ? null : wood,
        roughness: metal ? 0.43 : 0.65,
      }),
    );
  }
  function frame([x, z]: Spot, width: number, depth: number, holes: T.Path[]) {
    const w = width / 2,
      d = depth / 2,
      r = metal ? 0.005 : 0.009;
    const edge = new T.Shape();
    edge.moveTo(-w + r, -d);
    edge.lineTo(w - r, -d);
    edge.quadraticCurveTo(w, -d, w, -d + r);
    edge.lineTo(w, d - r);
    edge.quadraticCurveTo(w, d, w - r, d);
    edge.lineTo(-w + r, d);
    edge.quadraticCurveTo(-w, d, -w, d - r);
    edge.lineTo(-w, -d + r);
    edge.quadraticCurveTo(-w, -d, -w + r, -d);
    const bottom = surface(edge, base, metal ? "#ecdcb8" : "#b77f4b", 0.00055);
    edge.holes.push(...holes);
    const top = surface(
      edge,
      metal ? 0.006 : 0.009,
      metal ? "#31805b" : "#f2c583",
      0.00072,
    );
    bottom.position.set(x, 0, z);
    top.position.set(x, base, z);
    root.add(bottom, top);
    for (const a of [-0.29, 0, 0.29])
      shadow(x + a * width, z, width * 0.79, depth * 1.52);
  }
  const seat = (x: number, z: number, onTable = false) =>
    new T.Vector3(x, (metal ? 0.026 : 0.032) + (onTable ? 0 : base), z);
  function insert(
    name: string,
    contour: T.Shape,
    tint: string,
    grip: Spot,
    initial: T.Vector3,
  ) {
    const [x, z] = grip;
    const group = new T.Group();
    group.name = name;
    const plate = surface(
      contour,
      metal ? 0.007 : 0.012,
      tint,
      metal ? 0.00035 : 0.00085,
    );
    plate.position.set(-x, -seat(0, 0, true).y, -z);
    const handle = metal ? brass : honey;
    const neck = new T.Mesh(stem, handle);
    neck.position.y = -0.012;
    group.add(plate, neck, new T.Mesh(knob, handle));
    group.position.copy(initial);
    root.add(group);
    return { group, initial };
  }
  type Inset = ReturnType<typeof insert>;
  type Move = { piece: Inset; from: T.Vector3; to: T.Vector3; start: number };
  const moves: Move[] = [];
  function transfer(
    piece: Inset,
    to: T.Vector3,
    start: number,
    restore: number,
  ) {
    moves.push(
      { piece, from: piece.initial, to, start },
      { piece, from: to, to: piece.initial, start: restore },
    );
  }
  function animate(duration: number, split: number) {
    moves.sort((a, b) => a.start - b.start);
    const hand = new T.Vector3(),
      gaze = new T.Vector3();
    const comparison = new T.Vector3(-0.05, 0.014, -0.05);
    const moved = new Set(moves.map((move) => move.piece));
    const loose = moves
      .filter(({ to }) => to.z > 0)
      .map(({ piece, to }) => ({
        piece,
        to,
        contact: shadow(
          to.x,
          to.z,
          metal ? 0.22 : 0.153,
          metal ? 0.115 : 0.153,
        ),
      }));
    function pose(seconds: number) {
      const t = clamp(seconds, 0, duration);
      for (const { group, initial } of moved) group.position.copy(initial);
      let active = 0;
      for (const [i, move] of moves.entries()) {
        if (t < move.start) break;
        active = i;
        const { piece, from, to } = move,
          s = t - move.start;
        piece.group.position.lerpVectors(from, to, smoothstep(s, 1.66, 2.68));
        piece.group.position.y =
          lerp(from.y, 0.115, smoothstep(s, 1.16, 1.84)) -
          (0.115 - to.y) * smoothstep(s, 2.5, 3.23);
      }
      const { piece, start } = moves[active];
      const s = t - start,
        current = piece.group.position;
      const previous = moves[active - 1];
      const rest = !previous || start - previous.start > 4.5;
      const approach = smoothstep(s, 0, 0.72);
      hand.lerpVectors(rest ? parked : previous.to, current, approach);
      hand.y = lerp(
        rest ? parked.y : previous.to.y + 0.052,
        current.y,
        smoothstep(s, 0.61, 0.94),
      );
      hand.y += 0.052 * smoothstep(s, 3.46, 4);
      const grip = smoothstep(s, 0.94, 1.16) - smoothstep(s, 3.23, 3.46);
      gaze.lerpVectors(
        rest ? comparison : previous.to,
        current,
        smoothstep(s, -0.02, 0.38),
      );
      if (s >= 4) {
        const next = moves[active + 1];
        const withdraw = smoothstep(
          s,
          4,
          next && next.start - start <= 5 ? 5 : 5.2,
        );
        hand.lerp(parked, withdraw);
        hand.y += 0.033 * Math.sin(Math.PI * withdraw);
        gaze.lerp(comparison, smoothstep(s, 4, 4.81));
      }
      for (const { piece, to, contact } of loose) {
        const { y, z } = piece.group.position;
        contact.position.z = z;
        contact.material.opacity = 1 - smoothstep(y, to.y, 0.098);
        contact.visible = z > -0.018 && contact.material.opacity > 0.001;
      }
      reach(t, hand, grip, 0, gaze);
    }
    pose(0);
    return { root, pose, duration, split };
  }
  return { frame, insert, seat, transfer, animate };
}
