import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Finishes, Space } from "../architecture";
import { paint, randomSequence } from "../textures";

// Diffuse garden colour through the fluted panes. They stay opaque so a
// closed door never gives a view past the edge of a loaded scene.
function flutedGlass() {
  return paint(384, 512, (c) => {
    const light = c.createLinearGradient(0, 0, 0, 512);
    light.addColorStop(0, "#ccdedf");
    light.addColorStop(0.42, "#ecede1");
    light.addColorStop(0.8, "#9fab8b");
    light.addColorStop(1, "#b8bca7");
    c.fillStyle = light;
    c.fillRect(0, 0, 384, 512);
    const random = randomSequence(454);
    for (let i = 0; i < 36; i++) {
      const x = random() * 384;
      const y = 110 + 350 * random() + 85 * Math.sin(x / 60);
      const haze = c.createRadialGradient(x, y, 0, x, y, 94);
      haze.addColorStop(0, i % 3 ? "#23584c4f" : "#f8edd754");
      haze.addColorStop(1, "#77946500");
      c.fillStyle = haze;
      c.fillRect(x - 94, y - 94, 188, 188);
    }
    for (let x = 0; x < 384; x += 8) {
      c.fillStyle = "#233e411c";
      c.fillRect(x, 0, 2, 512);
      c.fillStyle = "#fffde84a";
      c.fillRect(x + 2, 0, 2, 512);
    }
  });
}

export function frontDoor(space: Space, finishes: Finishes, approach: boolean) {
  const { board, mesh, target, scene } = space;
  const oak = "#b67643",
    honey = "#d69758",
    walnut = "#88512f";
  const glass = new T.MeshPhongMaterial({
    map: finishes.texture(flutedGlass),
    color: "#b8d2cf",
    emissive: "#304947",
    specular: "#c5e1e2",
    shininess: 25,
    side: T.DoubleSide,
  });
  const metal = new T.MeshStandardMaterial({
    color: "#f7c369",
    metalness: 0.34,
    roughness: 0.31,
  });
  const timber = new T.MeshStandardMaterial({
    map: finishes.wood,
    vertexColors: true,
    roughness: 0.54,
  });

  // The head, transom and threshold stay put while the doors open.
  const pivot = 1.34,
    z = 8.5;
  board(0, 0.009, 8.456, 2.84, 0.024, 0.36, walnut);
  board(0, 2.98, 8.424, 2.99, 0.15, 0.335, oak);
  board(0, 3.072, 8.424, 3.115, 0.059, 0.405, honey);
  board(0, 2.459, 8.451, 2.72, 0.115, 0.201, walnut);
  const transom = mesh(new T.PlaneGeometry(2.712, 0.413), glass, 0, 2.71, z);
  transom.castShadow = false;
  for (const x of [-1, -0.5, 0, 0.5, 1])
    board(pivot * x, 2.71, z, x ? 0.046 : 0.087, 0.41, 0.088, oak);
  for (const side of [-1, 1]) {
    board(side * 1.42, 1.46, 8.424, 0.144, 2.92, 0.331, oak);
    board(side * 1.501, 1.46, 8.424, 0.036, 2.92, 0.36, honey);
    board(side * 1.42, 0.108, 8.424, 0.183, 0.215, 0.379, walnut);
  }

  function leaf(side: number) {
    const hinge = new T.Group();
    hinge.position.set(side * pivot, 0, z);
    scene.add(hinge);
    const wood: T.BufferGeometry[] = [],
      brass: T.BufferGeometry[] = [];
    // Measure from the meeting edge so both sides use the same joinery.
    const localX = (distance: number) => side * (distance - pivot);
    function rail(
      x: number,
      y: number,
      w: number,
      h: number,
      d: number,
      tint = oak,
    ) {
      const g = new RoundedBoxGeometry(w, h, d, 1, 0.005);
      const { uv } = g.attributes;
      const colors = new Float32Array(uv.count * 3);
      const color = new T.Color(tint);
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i) * w,
          v = uv.getY(i) * h;
        // Run the grain along the length of each stile or rail.
        uv.setXY(i, (w > h ? u : v) * 0.85 + side * x, (w > h ? v : u) + y);
        color.toArray(colors, i * 3);
      }
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
      wood.push(g.translate(localX(x), y, 0));
    }
    rail(0.093, 1.214, 0.186, 2.36, 0.094);
    rail(1.265, 1.214, 0.148, 2.36, 0.094);
    rail(0.687, 0.124, 1.012, 0.18, 0.092);
    rail(0.687, 0.477, 1.012, 0.532, 0.057, walnut);
    rail(0.687, 0.477, 0.93, 0.454, 0.072, honey);
    rail(0.687, 0.477, 0.896, 0.421, 0.081);
    rail(0.687, 0.816, 1.012, 0.15, 0.098);
    rail(0.687, 2.316, 1.012, 0.156, 0.094);
    rail(0.687, 1.564, 0.046, 1.35, 0.071);
    for (const y of [0.908, 1.341, 1.794, 2.22])
      rail(0.687, y, 1.012, 0.04, 0.074, honey);
    const pane = mesh(
      new T.PlaneGeometry(1.018, 1.36),
      glass,
      localX(0.687),
      1.565,
      0,
      hinge,
    );
    pane.castShadow = false;

    // Pulls and escutcheons on both faces are fixed to the moving stile.
    for (const face of [-1, 1]) {
      const x = localX(0.105);
      for (const y of [0.956, 1.39]) {
        const mount = new T.CylinderGeometry(0.049, 0.049, 0.018, 20);
        brass.push(mount.rotateX(Math.PI / 2).translate(x, y, 0.054 * face));
      }
      const pull = new T.CatmullRomCurve3([
        new T.Vector3(x, 0.956, 0.056 * face),
        new T.Vector3(x, 0.971, 0.128 * face),
        new T.Vector3(x, 1.025, 0.143 * face),
        new T.Vector3(x, 1.321, 0.143 * face),
        new T.Vector3(x, 1.375, 0.128 * face),
        new T.Vector3(x, 1.39, 0.056 * face),
      ]);
      brass.push(new T.TubeGeometry(pull, 20, 0.019, 10));
    }
    // Three draw calls per leaf, even up close.
    mesh(mergeGeometries(wood), timber, 0, 0, 0, hinge).castShadow = false;
    mesh(mergeGeometries(brass), metal, 0, 0, 0, hinge).castShadow = false;
    return hinge;
  }
  const hit = target(
    approach ? "front-door" : "front-exit",
    0,
    1.21,
    z,
    2.68,
    2.42,
    0.14,
  );
  hit.userData.hinge = leaf(-1);
  hit.userData.opposite = leaf(1);
  hit.userData.swing = approach ? 1 : -1;
}
