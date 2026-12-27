import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import continents from "../../src/content/geography/continents.json";
import { paint, shade } from "../textures";
import { seatedGuide } from "./seatedGuide";

const { smoothstep, clamp } = T.MathUtils;
const unit = 0.0006;
const centreZ = -0.045;
const split = 13,
  duration = 2 * split;

// Each Natural Earth path contains several disjoint land masses. Only the
// continuous piece pierced by the knob can be picked up. Print the islands
// and the fragments across the edge of a hemisphere on the board itself.
function mainland({ path, knob }: (typeof continents)[number]) {
  const [kx, ky] = knob;
  for (const ring of path.split("Z")) {
    const points = Array.from(
      ring.matchAll(/[ML]([\d.]+),([\d.]+)/g),
      ([, x, y]) => new T.Vector2(Number(x), Number(y)),
    );
    let inside = false;
    for (let i = 0; i < points.length; i++) {
      const { x, y } = points[i],
        b = points[(i + 1) % points.length];
      const crosses = (y <= ky && b.y > ky) || (y > ky && b.y <= ky);
      if (crosses && kx < x + ((ky - y) * (b.x - x)) / (b.y - y))
        inside = !inside;
    }
    if (inside)
      return points.map((p) => p.set((p.x - 400) * unit, (200 - p.y) * unit));
  }
  throw new Error("Continent knob lies outside its coast");
}

function atlas() {
  return paint(1600, 800, (c) => {
    c.scale(2, 2);
    c.fillStyle = "#dfb576";
    c.fillRect(0, 0, 800, 400);
    for (const x of [205, 595]) {
      c.save();
      c.beginPath();
      c.arc(x, 200, 171, 0, Math.PI * 2);
      const ocean = c.createRadialGradient(x - 36, 162, 20, x, 200, 171);
      ocean.addColorStop(0, "#9ccfde");
      ocean.addColorStop(1, "#69aabd");
      c.fillStyle = ocean;
      c.fill();
      c.strokeStyle = "#845a35";
      c.lineWidth = 3;
      c.stroke();
      c.clip();
      c.strokeStyle = "#e1fcff75";
      c.lineWidth = 1;
      for (const rx of [58, 115, 153]) {
        c.beginPath();
        c.ellipse(x, 200, rx, 170, 0, 0, 2 * Math.PI);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(x, 30);
      c.lineTo(x, 370);
      c.moveTo(x - 170, 200);
      c.lineTo(x + 170, 200);
      c.stroke();
      c.restore();
    }
    for (const land of continents) {
      const shape = new Path2D(land.path);
      c.fillStyle = land.color;
      c.fill(shape);
      c.strokeStyle = "#664930";
      c.lineWidth = 2;
      c.lineJoin = "round";
      c.stroke(shape);
    }
  });
}

export function mapLesson(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const root = new T.Group();
  root.position.copy(origin);
  const reach = seatedGuide(gltf, origin, "knob");
  const frame = new T.MeshStandardMaterial({ map: wood, color: "#c99861" });
  const base = new T.Mesh(
    new RoundedBoxGeometry(0.495, 0.012, 0.255, 2, 0.003),
    frame,
  );
  base.position.set(0, 0.006, centreZ);
  root.add(base);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.61, 0.355).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: shade(),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.position.set(0, 0.0003, centreZ);
  root.add(shadow);
  const board = new T.Shape([
    new T.Vector2(-0.24, -0.12),
    new T.Vector2(-0.24, 0.12),
    new T.Vector2(0.24, 0.12),
    new T.Vector2(0.24, -0.12),
  ]);
  const edge = new T.MeshStandardMaterial({ color: "#91603b", map: wood });
  const knob = new T.SphereGeometry(0.009, 24, 16);
  const stem = new T.CylinderGeometry(0.004, 0.005, 0.014, 16).translate(
    0,
    -0.011,
    0,
  );
  const handle = new T.MeshStandardMaterial({
    map: wood,
    color: "#fcc27b",
    roughness: 0.48,
  });
  const knobShade = new T.PlaneGeometry(0.026, 0.026).rotateX(-Math.PI / 2);
  const contact = new T.MeshBasicMaterial({
    map: shadow.material.map,
    transparent: true,
    depthWrite: false,
    opacity: 0.73,
  });
  const pieces = continents.map((land) => {
    const points = mainland(land);
    if (land.id === "south-america" || land.id === "africa")
      board.holes.push(new T.Path(points));
    const group = new T.Group();
    group.name = land.name;
    const x = (land.knob[0] - 400) * unit,
      z = (land.knob[1] - 200) * unit;
    const home = new T.Vector3(x, 0.04, centreZ + z);
    const plate = new T.ExtrudeGeometry(new T.Shape(points), {
      depth: 0.009,
      bevelEnabled: false,
    })
      .rotateX(-Math.PI / 2)
      .translate(-x, -0.027, -z);
    const xy = plate.attributes.position;
    for (let i = 0; i < xy.count; i++)
      plate.attributes.uv.setXY(i, 0.5 + xy.getX(i) * 3, 0.5 + xy.getZ(i) * 4);
    const colour = new T.MeshStandardMaterial({
      color: land.color,
      map: wood,
      roughness: 0.54,
    });
    group.add(
      new T.Mesh(plate, [colour, edge]),
      new T.Mesh(stem, handle),
      new T.Mesh(knob, handle),
    );
    const foot = new T.Mesh(knobShade, contact);
    foot.position.set(0.001, -0.0178, 0.001);
    group.add(foot);
    group.position.copy(home);
    root.add(group);
    return { group, home, id: land.id };
  });
  const face = new T.ExtrudeGeometry(board, {
    depth: 0.006,
    bevelEnabled: false,
  }).rotateX(-Math.PI / 2);
  const coords = face.attributes.position;
  for (let i = 0; i < coords.count; i++)
    face.attributes.uv.setXY(
      i,
      0.5 + coords.getX(i) / 0.48,
      0.5 - coords.getZ(i) / 0.24,
    );
  const top = new T.Mesh(face, [
    new T.MeshStandardMaterial({ map: atlas() }),
    edge,
  ]);
  top.position.set(0, 0.012, centreZ);
  root.add(top);

  const moving = ["south-america", "africa"].map((id) =>
    pieces.find((p) => p.id === id)!,
  );
  // The school renderer bakes static shadows once. This translucent shadow
  // can move with either piece without redrawing the whole room's shadows.
  const cast = new T.Mesh(
    new T.PlaneGeometry(0.135, 0.175).rotateX(-Math.PI / 2),
    contact.clone(),
  );
  root.add(cast);
  const rest = new T.Vector3(-0.2, 0.085, -0.19);
  const hand = new T.Vector3(),
    gaze = new T.Vector3();
  function pose(seconds: number) {
    const t = clamp(seconds, 0, duration);
    const second = t >= split;
    const s = second ? t - split : t;
    for (const piece of moving) piece.group.position.copy(piece.home);
    const { group, home } = moving[second ? 1 : 0];
    const lift = smoothstep(s, 2.1, 3.4) - smoothstep(s, 8.9, 10.2);
    const aside = smoothstep(s, 3.2, 5) - smoothstep(s, 7.3, 9.1);
    // Carry both pieces towards the guide's right, keeping their openings
    // visible on the other side of her forearm while she pauses.
    group.position.x -= aside * (second ? 0.18 : 0.104);
    group.position.y += lift * 0.073;
    group.position.z += aside * (second ? 0.089 : 0.021);
    cast.position.set(
      group.position.x + 0.018 * lift,
      0.0183,
      group.position.z + 0.008 * lift,
    );
    cast.material.opacity = 0.32 * lift;
    cast.visible = lift > 0;
    hand.lerpVectors(rest, group.position, smoothstep(s, 0.2, 1.3));
    hand.y +=
      0.055 *
      (smoothstep(s, 0.2, 1.3) -
        smoothstep(s, 1.3, 1.8) +
        smoothstep(s, 10.5, 11));
    hand.lerp(rest, smoothstep(s, 11, 12.6));
    const grip = smoothstep(s, 1.8, 2.1) - smoothstep(s, 10.2, 10.5);
    gaze.copy(group.position).lerp(home, smoothstep(s, 5.6, 6.6));
    gaze.lerp(moving[0].home, smoothstep(s, 11, 12.85));
    if (second) gaze.lerpVectors(moving[0].home, gaze, smoothstep(s, 0, 0.7));
    reach(t, hand, grip, 0, gaze);
  }
  pose(0);
  return { root, pose, duration, split };
}
