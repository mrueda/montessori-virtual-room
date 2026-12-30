import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Finishes, Space } from "../architecture";
import { paint, randomSequence } from "../textures";

// The same fine coat catches the light on both rabbits. Colour changes
// (including the Dutch rabbit's blaze) follow the shape of the animal.
function coat() {
  const rand = randomSequence(519);
  return paint(384, 384, (c) => {
    c.fillStyle = "#ece9e6";
    c.fillRect(0, 0, 384, 384);
    for (let i = 0; i < 16000; i++) {
      const x = 384 * rand(),
        y = 384 * rand();
      c.strokeStyle = i % 3 ? "#fffcf76d" : "#3320162c";
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(
        x + 1.9 * Math.sin(x * 0.13) + rand() * 3 - 1.5,
        y + rand() * 12,
      );
      c.stroke();
    }
  });
}

const cream = new T.Color("#fff9eb");
const { smoothstep } = T.MathUtils;
type Paint = (x: number, y: number, z: number) => T.Color;

// Round a stack of elliptical sections into a continuous contour. In local
// coordinates +Z points from the tail towards the nose. The first and last
// rings close the ends. Preserve a UV seam without a seam in the normals.
type Section = [z: number, centreY: number, width: number, height: number];
function contour(sections: Section[], shade: Paint) {
  const sides = 32;
  const xyz: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    triangles: number[] = [];
  for (const [j, [z, cy, a, b]] of sections.entries()) {
    for (let i = 0; i <= sides; i++) {
      const angle = (Math.PI * 2 * i) / sides;
      const x = Math.sin(angle) * a,
        y = cy + Math.cos(angle) * b;
      xyz.push(x, y, z);
      uv.push(i / sides, j / (sections.length - 1));
      const colour = shade(x, y, z);
      rgb.push(colour.r, colour.g, colour.b);
      if (i && j) {
        const n = xyz.length / 3 - 1;
        triangles.push(
          n - sides - 2,
          n - 1,
          n,
          n - sides - 2,
          n,
          n - sides - 1,
        );
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(triangles);
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  const normals = geo.attributes.normal;
  const normal = new T.Vector3(),
    other = new T.Vector3();
  for (let i = 0; i < normals.count; i += sides + 1) {
    normal
      .fromBufferAttribute(normals, i)
      .add(other.fromBufferAttribute(normals, i + sides))
      .normalize();
    for (const n of [i, i + sides])
      normals.setXYZ(n, normal.x, normal.y, normal.z);
  }
  return geo;
}

function oval(
  color: string,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  c: number,
  lean = 0,
) {
  const g = new T.SphereGeometry(1, 12, 8);
  g.scale(a, b, c).rotateX(lean).translate(x, y, z);
  const rgb = new Float32Array(g.attributes.position.count * 3);
  const tint = new T.Color(color);
  for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
  return g.setAttribute("color", new T.BufferAttribute(rgb, 3));
}

function whiskers() {
  const xyz: number[] = [];
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const base = 0.0045 * i - 0.032;
      const spread = (i - 2.5) * 0.006;
      const p0 = [s * 0.018, base, 0.081],
        p1 = [s * 0.066, base + spread + 0.005, 0.079],
        p2 = [
          s * (0.109 + 0.005 * Math.cos(i * 3)),
          base + spread + 0.009,
          0.037,
        ];
      const edge = [p1[0], p1[1] + 0.0008, p1[2]];
      xyz.push(...p0, ...p1, ...edge, ...p1, ...p2, ...edge);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  return new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      color: "#fff9df",
      transparent: true,
      opacity: 0.66,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
}

function ear(dutch: boolean) {
  // A folded rim around a hollow pink pinna. Turn the long axis upwards.
  const inside = new T.Color(dutch ? "#ddada7" : "#ebaca0");
  const outside = new T.Color(dutch ? "#414043" : "#915035");
  const tip = new T.Color(dutch ? "#252736" : "#562e25");
  const geo = contour(
    [
      [0, 0, 0.009, 0.009],
      [0.025, 0, 0.013, 0.012],
      [0.057, 0, 0.022, 0.013],
      [0.084, 0, 0.024, 0.013],
      [0.111, 0, 0.021, 0.01],
      [0.136, 0, 0.014, 0.006],
      [0.148, 0, 0.007, 0.004],
      [0.151, 0, 0, 0],
    ],
    (_x, y, z) =>
      outside
        .clone()
        .lerp(
          inside,
          smoothstep(-y, 0.001, 0.005) * smoothstep(z, 0.024, 0.069),
        )
        .lerp(tip, smoothstep(z, 0.138, 0.151) * 0.87),
  );
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getZ(i) / 0.151;
    const fold = 1 - Math.min(1, Math.abs(p.getX(i)) / 0.021);
    p.setY(i, p.getY(i) + 0.016 * Math.sin(u * Math.PI) * fold + 0.018 * u * u);
  }
  geo.computeVertexNormals();
  return geo.rotateX(-Math.PI / 2);
}

type Stop = [start: number, x: number, z: number, facing: number];

// Coordinates are measured from the front of the run. Each loop has a
// grassy patch near the observer, a turn, a visit to the rack and a return.
// The two routes have different lengths and pauses so they drift apart.
const chestnutRoute: Stop[] = [
  [0, -0.401, -0.76, 0.68],
  [0.32, -0.432, -0.515, -0.24],
  [3.84, -0.497, -0.791, -2.88],
  [4.67, -0.516, -1.107, 1.59],
  [9.51, -0.401, -0.76, 0.68],
];
const dutchRoute: Stop[] = [
  [0, 0.432, -0.807, -0.76],
  [1.71, 0.468, -0.548, 0.149],
  [6.26, 0.516, -0.81, 2.92],
  [7.03, 0.445, -1.069, -1.46],
  [11.4, 0.432, -0.807, -0.76],
];

function turn(a: number, b: number, t: number) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
}

function hop(route: Stop[], seconds: number) {
  const duration = 0.65;
  const t = seconds % (route.at(-1)![0] + 3.04);
  const next = route.findIndex(([start], i) => i > 0 && t < start + duration);
  const i = next === -1 ? route.length - 1 : next;
  const p = T.MathUtils.clamp((t - route[i][0]) / duration, 0, 1);
  const rack =
    smoothstep(t, route[3][0] + 0.68, route[3][0] + 1.12) *
    (1 - smoothstep(t, route[4][0] - 0.5, route[4][0]));
  return stride(route[i - 1], route[i], p, rack);
}

function stride(from: Stop, to: Stop, p: number, rack = 0) {
  const [, fromX, fromZ, fromYaw] = from;
  const [, toX, toZ, toYaw] = to;
  const direction = Math.atan2(toX - fromX, toZ - fromZ);
  // Let the eyes and ears lead the change in direction.
  const yaw = turn(
    turn(fromYaw, direction, smoothstep(p, 0, 0.49)),
    toYaw,
    smoothstep(p, 0.49, 0.98),
  );
  const move = smoothstep(p, 0.235, 0.811);
  const arc = Math.max(0, 1 - ((p - 0.511) / 0.208) ** 2);
  // A short crouch stores energy. The hind legs push last. On landing
  // the forepaws take weight before the hind feet come under the body.
  const crouch =
    Math.sin(Math.PI * smoothstep(p, 0.04, 0.328)) +
    0.72 * Math.sin(Math.PI * smoothstep(p, 0.699, 0.955));
  const push = Math.sin(Math.PI * smoothstep(p, 0.195, 0.512));
  const land = Math.sin(Math.PI * smoothstep(p, 0.505, 0.877));
  return {
    x: T.MathUtils.lerp(fromX, toX, move),
    z: T.MathUtils.lerp(fromZ, toZ, move),
    yaw,
    glance:
      Math.sin(direction - yaw) *
      Math.sin(Math.PI * smoothstep(p, 0, 0.49)) *
      0.5,
    p,
    move,
    arc,
    crouch,
    push,
    land,
    rack,
    stride: Math.hypot(toX - fromX, toZ - fromZ),
    alert: Math.max(
      smoothstep(p, 0, 0.165) * (1 - smoothstep(p, 0.81, 1)),
      rack,
    ),
  };
}

export function rabbit(
  space: Space,
  finishes: Finishes,
  x: number,
  z: number,
  floor: number,
  dutch: boolean,
) {
  const { scene } = space;
  const root = new T.Group();
  scene.add(root);
  root.name = dutch ? "Dutch rabbit" : "Chestnut rabbit";
  const brown = new T.Color(dutch ? "#5c5960" : "#b36a3d");
  const honey = new T.Color(dutch ? "#77747a" : "#d8985c");
  const dark = new T.Color(dutch ? "#343239" : "#814121");
  const toes = dutch ? "#fff9ee" : "#ebb47d";
  const fur = new T.MeshLambertMaterial({
    vertexColors: true,
    map: finishes.texture(coat),
  });
  function join(
    parent: T.Object3D,
    parts: T.BufferGeometry[],
    material: T.Material = fur,
  ) {
    const mesh = new T.Mesh(mergeGeometries(parts), material);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.72, 0.93),
    space.shadeMat.clone(),
  );
  shadow.position.y = 0.002;
  shadow.rotation.x = -Math.PI / 2;
  const chest = new T.Group();
  root.add(chest, shadow);
  join(chest, [
    contour(
      [
        [-0.21, 0.104, 0, 0],
        [-0.2, 0.109, 0.054, 0.06],
        [-0.165, 0.117, 0.095, 0.103],
        [-0.117, 0.116, 0.114, 0.115],
        [-0.066, 0.118, 0.115, 0.116],
        [-0.007, 0.11, 0.106, 0.108],
        [0.042, 0.113, 0.094, 0.105],
        [0.082, 0.117, 0.086, 0.097],
        [0.125, 0.136, 0.073, 0.086],
        [0.154, 0.154, 0.055, 0.057],
        [0.167, 0.16, 0, 0],
      ],
      (_x, y, z) =>
        honey
          .clone()
          .lerp(dark, smoothstep(y, 0.1, 0.25))
          .lerp(
            cream,
            Math.max(
              1 - smoothstep(y, 0.045, 0.109),
              dutch ? smoothstep(z, -0.016, 0.031) : 0,
            ),
          ),
    ),
    oval("#fff4d8", 0, 0.101, -0.213, 0.041, 0.039, 0.037),
    ...[-1, 1].map((s) =>
      oval(
        dutch ? "#615e63" : "#b57343",
        s * 0.067,
        0.079,
        -0.094,
        0.056,
        0.076,
        0.111,
        -0.1,
      ),
    ),
  ]);
  // Pair the paws for each bound. In flight the rear feet trail behind
  // before catching up with the front pair, which lands first.
  function paws(front: boolean) {
    const radius = front ? 0.018 : 0.02;
    const spread = front ? 0.044 : 0.081;
    const z = front ? 0.143 : -0.015;
    const pair = join(
      root,
      [-1, 1].map((s) =>
        oval(
          toes,
          s * spread,
          0,
          0,
          front ? 0.024 : 0.032,
          radius,
          front ? 0.051 : 0.084,
        ),
      ),
    );
    pair.name = front ? "Front paws" : "Hind paws";
    const limbs = join(
      root,
      [-1, 1].map((s) =>
        oval(
          front ? (dutch ? "#fff6eb" : "#cc884c") : toes,
          s * spread,
          0,
          0,
          0.024,
          0.5,
          0.024,
        ),
      ),
    );
    const shadow = new T.Mesh(
      new T.PlaneGeometry(front ? 0.26 : 0.42, front ? 0.21 : 0.35),
      space.shadeMat.clone(),
    );
    shadow.rotation.x = -Math.PI / 2;
    root.add(shadow);
    const shoulder = new T.Vector3();
    return (step: ReturnType<typeof hop>) => {
      const phase = smoothstep(
        step.p,
        front ? 0.175 : 0.325,
        front ? 0.729 : 0.891,
      );
      const airborne = Math.sin(Math.PI * phase);
      const lift = front ? 0.121 : 0.087;
      const lead = front ? 0.025 : -0.065;
      pair.position.set(
        0,
        radius + lift * airborne,
        z + (phase - step.move) * step.stride + lead * airborne,
      );
      pair.rotation.x = (front ? -0.34 : 0.77) * airborne;
      shoulder
        .set(0, front ? 0.119 : 0.085, front ? 0.111 : -0.099)
        .applyMatrix4(chest.matrix);
      const dz = shoulder.z - pair.position.z,
        dy = shoulder.y - pair.position.y;
      limbs.position.lerpVectors(pair.position, shoulder, 0.5);
      limbs.rotation.x = Math.atan2(dz, dy);
      limbs.scale.y = Math.hypot(dz, dy);
      shadow.position.set(0, 0.003, pair.position.z);
      shadow.material.opacity = 0.85 * (1 - 0.82 * airborne);
    };
  }
  const frontFeet = paws(true),
    rearFeet = paws(false);
  const head = new T.Group();
  head.name = "Head";
  chest.add(head);
  const skull = contour(
    [
      [-0.083, -0.005, 0, 0],
      [-0.065, 0.01, 0.05, 0.052],
      [-0.04, 0.01, 0.066, 0.071],
      [-0.016, 0.009, 0.071, 0.074],
      [0.011, 0.005, 0.073, 0.072],
      [0.029, 0.001, 0.07, 0.067],
      [0.045, -0.004, 0.061, 0.059],
      [0.062, -0.012, 0.052, 0.044],
      [0.078, -0.019, 0.032, 0.031],
      [0.086, -0.02, 0.024, 0.024],
      [0.092, -0.022, 0, 0],
    ],
    (x, y, z) => {
      const blaze =
        dutch && z > 0.023
          ? 1 - smoothstep(Math.abs(x), 0.008 - y * 0.21, 0.02 - y * 0.23)
          : 0;
      const cheek =
        smoothstep(z, -0.038, 0.052) * (1 - smoothstep(y, -0.038, -0.014));
      const highlight =
        1 -
        smoothstep(
          Math.hypot((Math.abs(x) - 0.06) * 1.6, y - 0.012, z - 0.039),
          0.012,
          0.03,
        );
      return honey
        .clone()
        .lerp(brown, smoothstep(y, -0.036, 0.016))
        .lerp(dark, smoothstep(y, 0.017, 0.089))
        .lerp(cream, Math.max(blaze, cheek, highlight * 0.7));
    },
  );
  const ears: T.Mesh[] = [];
  const muzzle: T.BufferGeometry[] = [
    skull,
    oval("#ffedd6", 0, -0.045, 0.066, 0.028, 0.012, 0.02),
  ];
  const eyes: T.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const pinna = join(head, [ear(dutch)]);
    pinna.name = s === -1 ? "Left ear" : "Right ear";
    pinna.position.set(s * 0.023, 0.054, -0.02);
    ears.push(pinna);
    muzzle.push(oval("#ffecd3", s * 0.016, -0.028, 0.076, 0.022, 0.019, 0.018));
    const eye = s * 0.055;
    eyes.push(
      oval("#2b1915", eye, 0, 0.041, 0.0102, 0.0123, 0.0142),
      oval("#110e10", eye + s * 0.003, 0.0005, 0.044, 0.008, 0.0105, 0.012),
      oval("#fffef0", eye + s * 0.009, 0.005, 0.051, 0.0026, 0.0026, 0.0026),
    );
  }
  join(head, muzzle);
  const gaze = join(
    head,
    eyes,
    new T.MeshPhongMaterial({
      vertexColors: true,
      shininess: 47,
      specular: "#565358",
    }),
  );
  gaze.position.y = 0.013;
  const nose = join(head, [
    oval("#d28379", 0, -0.015, 0.092, 0.011, 0.007, 0.006),
    ...[-1, 1].map((s) =>
      oval("#77433b", s * 0.006, -0.013, 0.097, 0.003, 0.0014, 0.001),
    ),
  ]);
  nose.name = "Nose";
  nose.add(whiskers());
  const route = dutch ? dutchRoute : chestnutRoute;
  function observe(
    seconds: number,
    freshHay: boolean,
    travel = 0,
    returning = false,
  ) {
    const t = seconds + (dutch ? 4.77 : 0);
    let step = hop(route, seconds);
    if (travel > 0) {
      // The chestnut rabbit passes behind the hay rack, clear of the bowl.
      // Both paths end inside the sill, away from the door's swing.
      const path: Stop[] = [[0, step.x, step.z, step.yaw]];
      if (dutch) {
        path.push(
          [0.6, 0.86, -0.75, 1.25],
          [1.2, 1.29, -0.57, 1.1],
          [1.8, 1.75, -0.42, -0.16],
        );
      } else {
        path.push(
          [0.58, -0.49, -1.02, 3],
          [1.16, -0.36, -1.54, 2],
          [1.74, 0.12, -1.54, 1.57],
          [2.32, 0.55, -1.28, 0.8],
          [2.9, 0.87, -0.87, 0.65],
          [3.48, 1.26, -0.44, 0.2],
        );
      }
      const i = path.findIndex(([end]) => end >= travel);
      const end = i < 0 ? path.length - 1 : i;
      const a = path[end - 1],
        b = path[end];
      const p = Math.min(1, (travel - a[0]) / (b[0] - a[0]));
      step = returning ? stride(b, a, 1 - p) : stride(a, b, p);
      step.alert = 1;
    }
    root.position.set(x + step.x, floor, z + step.z);
    root.rotation.y = step.yaw;
    const nibble =
      smoothstep(Math.sin(1.48 * t - 1.4), 0.15, 0.88) * (1 - step.alert);
    const listen = smoothstep(Math.cos(1.11 * t), 0.45, 0.95);
    const chew = Math.sin(t * 16.4);
    const feed = freshHay ? step.rack : 0;
    chest.position.y = 0.071 * step.arc + 0.021 * step.push + 0.026 * step.land;
    chest.rotation.x = -0.19 * step.push + 0.191 * step.land;
    chest.scale.y = 1 + 0.016 * Math.sin(4.4 * t) - 0.164 * step.crouch;
    chest.scale.z = 1 + 0.091 * step.arc - 0.035 * step.crouch;
    chest.updateMatrix();
    frontFeet(step);
    rearFeet(step);
    shadow.material.opacity = 0.79 - 0.32 * step.arc;
    head.position.y =
      0.219 +
      0.003 * Math.cos(4.4 * t) -
      nibble * (0.116 + 0.003 * chew) +
      feed * (0.021 + 0.002 * chew);
    head.position.z = 0.139 + nibble * 0.055 + 0.013 * step.arc + feed * 0.012;
    head.rotation.set(
      -0.13 + nibble * 0.81 + 0.036 * Math.cos(t * 2.7) - 0.081 * feed,
      ((dutch ? 0.09 : -0.19) + 0.25 * Math.sin(t * 0.92)) * (1 - step.alert) +
        step.glance,
      0.081 * Math.sin(t * 1.41),
    );
    ears.forEach((pinna, i) => {
      const s = i ? 1 : -1;
      pinna.rotation.set(
        -0.31 -
          0.42 * nibble +
          0.082 * s +
          0.14 * listen -
          0.39 * step.arc +
          0.17 * step.land,
        s * (0.27 + 0.4 * listen),
        -s * (0.17 + 0.049 * chew * listen + (i ? 0.26 : 0) * listen),
      );
    });
    nose.position.y = 0.0025 * Math.sin(t * 21.6) + 0.0015 * chew;
    const blink = Math.abs((t % 7.5) - 2.78);
    gaze.scale.y = 0.035 + 0.965 * smoothstep(blink, 0.014, 0.136);
    return step.p > 0 && step.p < 1;
  }
  observe(0, true);
  return observe;
}
