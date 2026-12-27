import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Finishes, Space } from "../architecture";
import { paint, randomSequence } from "../textures";

// Turned brass trim, darker where the spindle meets the rose. Bake the
// colours into each assembly so screws, collars and shadows can batch.
function brass() {
  return new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.32,
    roughness: 0.27,
  });
}

function tint(g: T.BufferGeometry, hex = "#f6c773") {
  const count = g.attributes.position.count;
  const color = new T.Color(hex);
  const values = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) color.toArray(values, i * 3);
  return g.setAttribute("color", new T.BufferAttribute(values, 3));
}

// Local +Z points out of the door. The spindle fits through the collar.
function rose() {
  const pieces = [
    tint(
      new T.LatheGeometry(
        [
          [0.049, -0.001],
          [0.049, 0.003],
          [0.046, 0.006],
          [0.043, 0.006],
          [0.041, 0.004],
          [0.039, 0.006],
          [0.027, 0.007],
          [0.024, 0.011],
          [0.024, 0.022],
          [0.022, 0.024],
          [0.018, 0.024],
        ].map(([radius, z]) => new T.Vector2(radius, z)),
        24,
      ).rotateX(Math.PI / 2),
      "#e6b365",
    ),
    tint(
      new T.CylinderGeometry(0.021, 0.021, 0.004, 20)
        .rotateX(Math.PI / 2)
        .translate(0, 0, 0.023),
      "#6d4624",
    ),
  ];
  for (const x of [-0.033, 0.033]) {
    pieces.push(
      tint(
        new T.CylinderGeometry(0.0035, 0.0045, 0.002, 10)
          .rotateX(Math.PI / 2)
          .translate(x, 0, 0.007),
        "#ffd995",
      ),
      tint(
        new T.BoxGeometry(0.0068, 0.001, 0.0007)
          .rotateZ(x > 0 ? 0.28 : -0.46)
          .translate(x, 0, 0.008),
        "#614129",
      ),
    );
  }
  return mergeGeometries(pieces);
}

function pushBar() {
  // Keep the entire middle section straight so the hand can meet it
  // anywhere from the low to the high part of a visitor's reach.
  const pieces = [tint(new T.CylinderGeometry(0.019, 0.019, 0.342, 20))];
  for (const end of [-1, 1]) {
    pieces.push(
      tint(
        new T.TorusGeometry(0.046, 0.019, 20, 8, Math.PI / 2)
          .rotateZ(end < 0 ? -Math.PI / 2 : 0)
          .rotateY(-Math.PI / 2)
          .translate(0, end * 0.171, -0.046),
      ),
      tint(
        new T.CylinderGeometry(0.019, 0.019, 0.042, 20)
          .rotateX(Math.PI / 2)
          .translate(0, end * 0.217, -0.067),
      ),
      tint(
        new T.TorusGeometry(0.019, 0.002, 6, 20)
          .rotateX(Math.PI / 2)
          .translate(0, end * 0.158, 0),
        "#cd924b",
      ),
    );
  }
  return mergeGeometries(pieces);
}

// Share the small moving assemblies between classroom doors. The lever
// turns around the spindle, so the grip follows the same arc as the hand.
export function classroomLeaves({ mesh, box }: Space, { wood }: Finishes) {
  const metal = brass();
  const plate = rose().rotateY(Math.PI / 2);
  const lever = mergeGeometries([
    tint(
      new T.CylinderGeometry(0.019, 0.019, 0.077, 16)
        .rotateZ(Math.PI / 2)
        .translate(0.116, 0, 0),
      "#e2af62",
    ),
    tint(
      new T.TorusGeometry(0.036, 0.016, 16, 8, Math.PI / 2)
        .rotateX(Math.PI / 2)
        .translate(0.154, 0, -0.036),
    ),
    tint(
      new T.CylinderGeometry(0.016, 0.016, 0.144, 16)
        .rotateX(Math.PI / 2)
        .translate(0.19, 0, -0.108),
    ),
    tint(
      new T.TorusGeometry(0.027, 0.016, 16, 6, Math.PI / 2)
        .rotateX(-Math.PI / 2)
        .translate(0.163, 0, -0.18),
    ),
    tint(
      new T.SphereGeometry(0.016, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2)
        .rotateZ(Math.PI / 2)
        .translate(0.163, 0, -0.207),
    ),
  ]);
  // Local +Z runs from hinge to latch. The hallway and the classroom
  // use the same oak leaf and both faces of the same moving spindle.
  return (pivot: T.Group, side: number, colour: string, rotation = 0) => {
    const leaf = new T.Group();
    leaf.rotation.y = rotation;
    pivot.add(leaf);
    box(
      0,
      1.18,
      0.74,
      0.12,
      2.36,
      1.48,
      "#af8055",
      wood,
      0.008,
      leaf,
    ).castShadow = false;
    for (const [y, height] of [
      [0.51, 0.8],
      [1.68, 1.19],
    ])
      box(
        0,
        y,
        0.74,
        0.175,
        height,
        1.18,
        colour,
        wood,
        0.008,
        leaf,
      ).castShadow = false;
    const handles = [-side, side].map((face) => {
      const mount = mesh(plate, metal, face * 0.06, 1.1, 1.23, leaf);
      const handle = mesh(lever, metal, 0, 1.1, 1.23, leaf);
      mount.castShadow = handle.castShadow = false;
      mount.scale.x = handle.scale.x = face;
      return handle;
    });
    pivot.userData.grip = (out: T.Vector3, press = 0) => {
      const angle = -Math.asin(0.05 / 0.11) * T.MathUtils.clamp(press, 0, 1);
      for (const handle of handles) handle.rotation.x = angle;
      return handles[0].localToWorld(out.set(0.19, 0, -0.11));
    };
  };
}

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
  const metal = brass();
  const bar = pushBar();
  const plates = mergeGeometries([
    rose().translate(0, -0.217, 0),
    rose().translate(0, 0.217, 0),
  ]);
  const fixed = mergeGeometries([
    plates.clone().translate(0, 0, 0.047),
    plates.rotateY(Math.PI).translate(0, 0, -0.047),
    bar.clone().rotateY(Math.PI).translate(0, 0, -0.143),
  ]);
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
    const wood: T.BufferGeometry[] = [];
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

    // Both sides use a push-to-release fitting. Only the visitor's side
    // moves in its collars. Batch the fixed pieces into one draw call.
    const face = approach ? 1 : -1;
    const x = localX(0.105);
    const mount = mesh(fixed, metal, x, 1.173, 0, hinge);
    const handle = mesh(bar, metal, x, 1.173, 0.143 * face, hinge);
    mount.castShadow = handle.castShadow = false;
    mount.scale.z = handle.scale.z = face;
    hinge.userData.grip = (out: T.Vector3, press = 0) => {
      handle.position.z =
        face * (0.143 - 0.008 * T.MathUtils.clamp(press, 0, 1));
      return handle.getWorldPosition(out);
    };

    mesh(mergeGeometries(wood), timber, 0, 0, 0, hinge).castShadow = false;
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
