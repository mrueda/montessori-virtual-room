import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { shade } from "../textures";
import { seatedGuide } from "./seatedGuide";

const { smoothstep, lerp, clamp } = T.MathUtils;
const count = 10,
  interval = 2.8,
  returnAt = 30;
const blockZ = -0.126,
  rowZ = 0.045;
const seated = 0.067,
  loose = 0.064,
  peak = 0.198;
const blockHeight = 0.05,
  base = seated - loose;
const centres = Array.from({ length: count }, (_, i) => ({
  x: lerp(-0.245, 0.245, i / (count - 1)),
  radius: 0.025 - 0.002 * i,
}));

// Cut the sockets all the way through the top. A common bottom board
// stops every cylinder at the same depth. Darken the grain inside the bores.
function block() {
  const outline = new T.Shape();
  outline.moveTo(-0.283, -0.039);
  outline.lineTo(-0.283, 0.039);
  outline.lineTo(0.283, 0.039);
  outline.lineTo(0.283, -0.039);
  outline.closePath();
  for (const { x, radius } of centres) {
    const hole = new T.Path();
    // Stagger the facets so the triangulator doesn't connect nearly
    // collinear vertices across all ten holes.
    const phase = x * 3.13;
    hole.absarc(x, 0, radius + 0.00133, phase, phase + Math.PI * 2, false);
    outline.holes.push(hole);
  }
  const bevel = 0.0008;
  const body = new T.ExtrudeGeometry(outline, {
    depth: blockHeight - base - 2 * bevel,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 16,
  });
  body.rotateX(-Math.PI / 2).translate(0, base + bevel, blockZ);
  const { position, normal, uv } = body.attributes;
  const colours = new Float32Array(position.count * 3);
  const honey = new T.Color("#da9b58"),
    shadow = new T.Color("#633419");
  const tint = new T.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i) - blockZ;
    const inside =
      Math.abs(x) < 0.275 && Math.abs(z) < 0.032 && normal.getY(i) < 0.96;
    tint.copy(honey);
    if (inside) tint.lerp(shadow, 1 - 0.42 * smoothstep(y, 0.028, 0.05));
    tint.toArray(colours, 3 * i);
    uv.setXY(
      i,
      0.5 + (Math.abs(normal.getX(i)) > 0.94 ? z : x) * 1.61,
      0.45 + 3.1 * (y + z),
    );
  }
  body.setAttribute("color", new T.BufferAttribute(colours, 3));
  return body;
}

// The piece origin is always the knob centre. The guide and material
// can share one target even while the cylinder is clear of its socket.
function turnedPiece(radius: number, index: number) {
  const rim = 0.00085;
  const top = blockHeight - seated;
  const profile = [
    [0, -loose],
    [radius - rim, -loose],
    [radius, -loose + rim],
    [radius, top - rim],
    [radius - rim, top],
    [0, top],
  ].map(([x, y]) => new T.Vector2(x, y));
  const barrel = new T.LatheGeometry(profile, 36);
  const stem = new T.CylinderGeometry(0.0039, 0.0047, 0.011, 18).translate(
    0,
    -0.0115,
    0,
  );
  const knob = new T.SphereGeometry(0.009, 24, 16);
  const sections = [barrel, stem, knob];
  sections.forEach((g, section) => {
    const { position, uv } = g.attributes;
    const colours = new Float32Array(position.count * 3);
    const tint = new T.Color(["#f2bd79", "#bc7538", "#df9550"][section]);
    for (let i = 0; i < position.count; i++) {
      const row = i % profile.length;
      const cap = section === 0 && (row < 2 || row >= profile.length - 2);
      const u = cap ? position.getX(i) : uv.getX(i) * 0.08;
      const v = cap ? position.getZ(i) : position.getY(i);
      uv.setXY(i, index * 0.108 + u * 3, 0.5 + v * 5);
      tint.toArray(colours, 3 * i);
    }
    g.setAttribute("color", new T.BufferAttribute(colours, 3));
  });
  return mergeGeometries(sections);
}

export function cylinders(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const root = new T.Group();
  root.position.copy(origin);
  const reach = seatedGuide(gltf, origin);
  const maple = new T.MeshStandardMaterial({
    map: wood,
    roughness: 0.58,
    vertexColors: true,
  });
  const body = new T.Mesh(block(), maple);
  root.add(body);
  const bottom = new T.Mesh(
    new T.BoxGeometry(0.565, base, 0.077),
    new T.MeshStandardMaterial({ map: wood, color: "#784729" }),
  );
  bottom.position.set(0, base / 2, blockZ);
  root.add(bottom);
  const mark = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const texture = shade();
  function contact(x: number, z: number, w: number, d: number) {
    const plane = new T.Mesh(
      mark,
      new T.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      }),
    );
    plane.position.set(x, 0.00022, z);
    plane.scale.set(w, 1, d);
    root.add(plane);
    return plane;
  }
  for (const x of [-0.17, 0, 0.17]) contact(x, blockZ, 0.33, 0.13);
  const pieces = centres.map(({ x, radius }, i) => {
    const mesh = new T.Mesh(turnedPiece(radius, i), maple);
    mesh.name = "Knobbed cylinder " + (i + 1);
    mesh.position.x = x;
    root.add(mesh);
    const shadow = contact(x, rowZ, radius * 3.3, radius * 3.3);
    return { mesh, shadow };
  });
  const hand = new T.Vector3(),
    focus = new T.Vector3();
  const home = new T.Vector3(-0.25, 0.102, -0.207);
  const clearance = 0.033;
  const compare = new T.Vector3(0, 0.044, -0.035);
  const duration = 60;
  const passDuration = interval * count;
  function pose(seconds: number) {
    const t = clamp(seconds, 0, duration);
    const replacing = t >= returnAt;
    const time = replacing ? t - returnAt : t;
    const active = Math.min(count - 1, Math.floor(time / interval));
    const step = time - interval * active;
    const from = replacing ? loose : seated,
      to = replacing ? seated : loose;
    const startZ = replacing ? rowZ : blockZ,
      endZ = replacing ? blockZ : rowZ;
    // Keep the lift vertical until the base clears the wood, and finish
    // the horizontal movement before lowering into the matching socket.
    for (let i = 0; i < count; i++) {
      const { mesh, shadow } = pieces[i];
      const s = time - interval * i;
      mesh.position.z = lerp(startZ, endZ, smoothstep(s, 1.39, 2.01));
      mesh.position.y =
        lerp(from, peak, smoothstep(s, 0.91, 1.5)) -
        (peak - to) * smoothstep(s, 1.91, 2.39);
      shadow.material.opacity =
        (1 - smoothstep(mesh.position.y, loose, 0.131)) *
        smoothstep(mesh.position.z, blockZ, rowZ);
      shadow.visible = shadow.material.opacity > 0.001;
    }
    const current = pieces[active].mesh.position;
    const previous = pieces[active - 1]?.mesh.position;
    const start = previous ?? (replacing ? current : home);
    focus.lerpVectors(start, current, smoothstep(step, 0, 0.45));
    hand.lerpVectors(start, current, smoothstep(step, 0, 0.51));
    const hover = start === home ? home.y : start.y + clearance;
    hand.y = lerp(hover, current.y, smoothstep(step, 0.51, 0.72));
    hand.y += clearance * smoothstep(step, 2.53, interval);
    const grip = smoothstep(step, 0.72, 0.91) - smoothstep(step, 2.39, 2.53);
    // Pause to compare the row and its openings, then return to the
    // largest cylinder. Every frame is independently reproducible.
    if (time >= passDuration) {
      const pause = time - passDuration;
      const slide = smoothstep(pause, 0.12, 1.94);
      const last = pieces[count - 1].mesh.position;
      hand.copy(last);
      hand.y += clearance;
      if (replacing) hand.lerp(home, slide);
      else {
        hand.x = lerp(last.x, centres[0].x, slide);
        hand.z -= 0.145 * Math.sin(Math.PI * slide);
      }
      hand.y += 0.057 * Math.sin(Math.PI * slide);
      focus.lerp(compare, smoothstep(pause, 0, 0.77));
      if (!replacing)
        focus.lerp(pieces[0].mesh.position, smoothstep(pause, 1, 1.91));
    }
    reach(t, hand, grip, 0, focus);
  }
  pose(0);
  return { root, duration, pose, split: 30 };
}
