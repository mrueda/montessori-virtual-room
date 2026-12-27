import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { drawCell } from "../../src/activities/cell-model/drawing";
import { initialState, point } from "../../src/activities/cell-model/model";
import { centres } from "../../src/activities/cell-model/shapes";
import { paint, shade } from "../textures";
import { seatedGuide } from "./seatedGuide";

const { smoothstep, clamp } = T.MathUtils;
const split = 13,
  duration = 2 * split;
const centreZ = -0.045,
  centreX = 0.036,
  unit = 0.00054;
const plateY = 0.016;

// Use the very same printed cutaway and coordinates as the interactive model.
// The nucleus and chloroplasts stand proud of the print like varnished insets.
function mountedCell(root: T.Group, wood: T.Texture) {
  const state = initialState();
  const ink = new T.MeshStandardMaterial({
    map: paint(1240, 960, (c) => {
      drawCell(c, state);
      c.globalCompositeOperation = "destination-over";
      c.fillStyle = "#fff9e8";
      c.fillRect(0, 0, 1240, 960);
    }),
  });
  const surface = new T.Mesh(
    new T.PlaneGeometry(620 * unit, 480 * unit).rotateX(-Math.PI / 2),
    ink,
  );
  surface.position.set(centreX, plateY, centreZ);
  root.add(surface);
  const outline = new T.MeshStandardMaterial({ map: wood, color: "#805633" });
  function inset(
    name: string,
    x: number,
    z: number,
    r: number,
    d: number,
    angle: number,
    h: number,
  ) {
    const shape = new T.Shape();
    shape.absellipse(0, 0, r * unit, d * unit, 0, Math.PI * 2, false);
    const model = new T.ExtrudeGeometry(shape, {
      depth: h,
      bevelEnabled: false,
      curveSegments: 26,
    })
      .rotateX(-Math.PI / 2)
      .rotateY(-angle);
    const p = model.attributes.position;
    for (let i = 0; i < p.count; i++) {
      model.attributes.uv.setXY(
        i,
        0.5 + (x + p.getX(i) / unit) / 620,
        0.5 - (z + p.getZ(i) / unit) / 480,
      );
    }
    const piece = new T.Mesh(model, [ink, outline]);
    piece.name = name;
    piece.position.set(centreX + x * unit, plateY - 0.0003, centreZ + z * unit);
    root.add(piece);
    return piece.position.clone().add(new T.Vector3(0, h + 0.001, 0));
  }
  const { x, z } = point(state, "nucleus");
  const nucleus = inset("Nucleus", x, z, 65, 65, 0, 0.009);
  const chloroplasts = centres.chloroplast.map(([x, z, a], i) =>
    inset("Chloroplast " + (i + 1), x, z, 51, 28, a, 0.006),
  );
  return { nucleus, chloroplasts };
}

export function cellLesson(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const root = new T.Group();
  root.position.copy(origin);
  const reach = seatedGuide(gltf, origin, "knob");
  const maple = new T.MeshStandardMaterial({
    map: wood,
    color: "#e3ac6f",
    roughness: 0.6,
  });
  const board = new T.Mesh(
    new RoundedBoxGeometry(0.45, 0.015, 0.282, 2, 0.003),
    maple,
  );
  board.position.set(0, 0.0075, centreZ);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.59, 0.38).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: shade(),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.position.set(0, 0.0003, centreZ);
  const rest = new T.Vector3(-0.166, 0.026, -0.103);
  const bed = new T.Mesh(
    new RoundedBoxGeometry(0.054, 0.002, 0.166, 2, 0.001),
    new T.MeshStandardMaterial({ color: "#315d4d" }),
  );
  bed.position.set(rest.x, 0.016, centreZ);
  root.add(board, shadow, bed);
  const { nucleus, chloroplasts } = mountedCell(root, wood);

  const pointer = new T.Group();
  pointer.name = "Wooden pointer";
  const grip = new T.Mesh(new T.SphereGeometry(0.009, 24, 16), maple);
  const shaft = new T.Mesh(
    new T.CylinderGeometry(0.0025, 0.005, 0.089, 20),
    maple,
  );
  shaft.position.y = 0.0445;
  const dark = new T.MeshStandardMaterial({ map: wood, color: "#613626" });
  const nib = new T.Mesh(
    new T.CylinderGeometry(0.001, 0.0025, 0.013, 16),
    dark,
  );
  nib.position.y = 0.0955;
  const collar = new T.Mesh(
    new T.CylinderGeometry(0.0052, 0.0052, 0.005, 16),
    dark,
  );
  collar.position.y = 0.014;
  pointer.add(shaft, grip, nib, collar);
  root.add(pointer);
  const length = 0.102;
  const parked = new T.Vector3(0, -0.079, 1).normalize();
  const working = new T.Vector3(0.32, -0.87, 0.32).normalize();
  const raised = rest.clone().addScaledVector(parked, length);
  raised.y = 0.09;
  const normal = new T.Vector3(0, 1, 0);
  const direction = new T.Vector3(),
    tip = new T.Vector3(),
    hand = new T.Vector3();
  const pause = new T.Vector3(-0.2, 0.09, -0.19);
  // The tip follows the relief, then the grip and wrist are reconstructed
  // from that tip and a rigid shaft. This remains reversible while scrubbing.
  function pose(seconds: number) {
    const t = clamp(seconds, 0, duration);
    const turn = smoothstep(t, 1.9, 3.8) - smoothstep(t, 22, 23.9);
    direction.lerpVectors(parked, working, turn).normalize();
    pointer.quaternion.setFromUnitVectors(normal, direction);
    tip.copy(rest).addScaledVector(parked, length);
    tip.lerp(raised, smoothstep(t, 1.6, 3) - smoothstep(t, 22.95, 24.3));
    function move(to: T.Vector3, start: number, end: number, arc: number) {
      const progress = smoothstep(t, start, end);
      tip.lerp(to, progress);
      tip.y += arc * Math.sin(Math.PI * progress);
    }
    if (t >= 3 && t < 22.95) {
      move(nucleus, 3, 4.6, 0.024);
      // Follow the inside of the circular boundary, then lift away to
      // compare three green structures at the cell's edge.
      const angle = Math.PI * 2 * smoothstep(t, 5.4, 10.6);
      const radius =
        0.027 * (smoothstep(t, 4.6, 5.4) - smoothstep(t, 10.6, 11.5));
      tip.x += radius * Math.cos(angle);
      tip.z += radius * Math.sin(angle);
      move(chloroplasts[1], 11.95, 13.8, 0.038);
      move(chloroplasts[0], 15.3, 16.75, 0.025);
      move(chloroplasts[3], 18.3, 20, 0.034);
      move(raised, 21.6, 22.95, 0.04);
    }
    pointer.position.copy(tip).addScaledVector(direction, -length);
    const close = smoothstep(t, 1.2, 1.6) - smoothstep(t, 24.3, 24.65);
    hand.lerpVectors(
      pause,
      pointer.position,
      smoothstep(t, 0, 1.2) - smoothstep(t, 24.65, 26),
    );
    reach(t, hand, close, 0, tip);
  }
  pose(0);
  return { root, pose, duration, split };
}
