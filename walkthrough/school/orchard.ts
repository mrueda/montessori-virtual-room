import * as T from "three";
import type { Space, Finishes } from "../architecture";
import { randomSequence } from "../textures";
import { bark, spray } from "./gardenTextures";

const up = new T.Vector3(0, 1, 0);

// Each section has one draw call for foliage, including its sunlit and
// shaded leaves. The cutouts are fixed to branches, so they never spin to
// face the visitor as the camera moves.
export function foliage(space: Space, finishes: Finishes) {
  const rand = randomSequence(349);
  const leaf = new T.MeshBasicMaterial({
    name: "Orchard foliage",
    map: finishes.texture(spray),
    side: T.DoubleSide,
    alphaTest: 0.43,
    alphaToCoverage: true,
    vertexColors: true,
  });
  const matrix = new T.Matrix4(),
    q = new T.Quaternion(),
    scale = new T.Vector3(),
    v = new T.Vector3();
  const colors = new Map<string, T.Color>();
  function batch() {
    return {
      xyz: [] as number[],
      uv: [] as number[],
      rgb: [] as number[],
      index: [] as number[],
    };
  }
  const patches = new Map<string, ReturnType<typeof batch>>();
  function sprig(
    center: T.Vector3,
    normal: T.Vector3,
    size: number,
    tint: string,
    brightness: number,
  ) {
    const key = Math.floor(center.x / 10) + "," + Math.floor(center.z / 10);
    if (!patches.has(key)) patches.set(key, batch());
    const { xyz, uv, rgb, index } = patches.get(key)!;
    const start = xyz.length / 3;
    if (!colors.has(tint)) colors.set(tint, new T.Color(tint));
    const col = colors.get(tint)!;
    q.setFromUnitVectors(up, normal);
    scale.set(size, size, size * (0.72 + rand() * 0.45));
    matrix.compose(center, q, scale);
    const rotation = rand() * 6.28,
      cos = Math.cos(rotation),
      sin = Math.sin(rotation);
    for (let i = 0; i < 4; i++) {
      const x = (i % 2) - 0.5,
        z = (i >> 1) - 0.5;
      v.set(x * cos + z * sin, 0, z * cos - x * sin).applyMatrix4(matrix);
      const light = brightness * Math.max(0.2, 1 + 0.29 * (v.y - center.y));
      xyz.push(v.x, v.y, v.z);
      rgb.push(col.r * light, col.g * light, col.b * light);
      uv.push(x + 0.5, z + 0.5);
    }
    // A soft fold keeps the spray legible even when seen from its edge.
    v.set(0, 0.18, 0).applyMatrix4(matrix);
    xyz.push(v.x, v.y, v.z);
    rgb.push(col.r * brightness, col.g * brightness, col.b * brightness);
    uv.push(0.5, 0.5);
    index.push(
      start,
      start + 2,
      start + 4,
      start + 2,
      start + 3,
      start + 4,
      start + 3,
      start + 1,
      start + 4,
      start + 1,
      start,
      start + 4,
    );
  }
  function finish() {
    for (const { xyz, uv, rgb, index } of patches.values()) {
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
      geo.setIndex(index);
      const canopy = new T.Mesh(geo, leaf);
      canopy.castShadow = true;
      canopy.matrixAutoUpdate = false;
      space.scene.add(canopy);
    }
  }
  return { sprig, finish };
}
export type Foliage = ReturnType<typeof foliage>;

export function orchard(space: Space, finishes: Finishes, leaves: Foliage) {
  const { cyl, mesh, surface, block, contact } = space;
  const rand = randomSequence(694);
  const trunk = finishes.texture(bark);
  const variation = randomSequence(9056);
  // A continuous tapered spline from the feet to the crown avoids the
  // visible seams and hard mitres of stacked cylinders at the forks.
  function limb(points: T.Vector3[], radii: number[], tint: string) {
    const path = new T.CatmullRomCurve3(points);
    const rings = points.length * 2;
    const sides = points.length === 4 ? 15 : 7;
    const geo = new T.TubeGeometry(path, rings, 1, sides);
    const { position, normal, uv } = geo.attributes;
    const v = new T.Vector3(),
      axis = new T.Vector3();
    const length = path.getLength();
    const phase = variation() * 6.28;
    for (let i = 0; i <= rings; i++) {
      const u = i / rings,
        section = path.getUtoTmapping(u, 0) * (radii.length - 1);
      const n = Math.min(radii.length - 2, Math.floor(section));
      const radius = T.MathUtils.lerp(radii[n], radii[n + 1], section - n);
      path.getPointAt(u, axis);
      for (let j = 0; j <= sides; j++) {
        const a = (j * 6.2831853) / sides;
        const k = i * (sides + 1) + j;
        const ripple =
          0.045 * Math.sin(a * 3 + phase + u * 5) +
          0.086 * Math.cos(a * 6 - 2 * u);
        v.fromBufferAttribute(normal, k)
          .multiplyScalar(radius * (1 + ripple))
          .add(axis);
        position.setXYZ(k, v.x, v.y, v.z);
        uv.setXY(k, j / sides, phase + (length * u) / 1.26);
      }
    }
    const center = points[1];
    geo.translate(-center.x, -center.y, -center.z);
    mesh(geo, surface(tint, trunk), center.x, center.y, center.z);
  }
  function branch(from: T.Vector3, to: T.Vector3, base: number, tip: number) {
    const axis = to.clone().sub(from),
      center = from.clone().lerp(to, 0.5);
    const b = cyl(
      center.x,
      center.y,
      center.z,
      tip,
      base,
      axis.length() + tip * 0.72,
      "#978974",
      trunk,
      base > 0.14 ? 12 : 6,
    );
    b.quaternion.setFromUnitVectors(up, axis.normalize());
  }
  const light = new T.Vector3(-0.5, 0.84, -0.3).normalize();
  const palettes = [
    "#94ae78",
    "#a2b664",
    "#809f73",
    "#89a253",
    "#acc673",
    "#729766",
  ];
  function crown(
    center: T.Vector3,
    r: number,
    height: number,
    tint: string,
    count: number,
  ) {
    const phase = rand() * 6.28;
    for (let i = 0; i < count; i++) {
      const angle = phase + i * 2.39996,
        y = ((i + 0.5) * 2) / count - 1;
      const radius = Math.sqrt(1 - y * y);
      const dir = new T.Vector3(
        radius * Math.cos(angle),
        y,
        radius * Math.sin(angle),
      );
      const p = dir.clone().multiplyScalar(r * (0.14 + rand() * 0.59));
      p.y *= height;
      p.add(center);
      const shade =
        0.52 + 0.54 * Math.max(0, dir.dot(light)) + 0.36 * rand() + y * 0.23;
      // Tilt the tips back into the crown, so their bases meet even
      // when the tree is silhouetted against the open sky.
      dir.x += rand() - 0.5;
      dir.y += rand() - 0.5;
      dir.z += rand() - 0.5;
      leaves.sprig(
        p,
        dir.normalize().negate(),
        r * (0.9 + rand() * 0.49),
        tint,
        shade,
      );
    }
  }
  function tree(x: number, z: number, k: number, distant = false) {
    const lean = variation() - 0.5;
    const base = new T.Vector3(x, -0.091, z);
    const root = base
      .clone()
      .add(new T.Vector3(0.08 * k, 0.63 * k, -0.045 * k));
    const fork = base
      .clone()
      .add(
        new T.Vector3(
          (rand() - 0.5 + lean) * 0.51 * k,
          (1.18 + rand() * 0.94) * k,
          (rand() - 0.5) * 0.65 * k,
        ),
      );
    const tip = fork
      .clone()
      .add(
        new T.Vector3(
          (0.28 + lean) * k,
          (1.89 + variation() * 0.83) * k,
          -0.32 * k,
        ),
      );
    const phase = rand() * Math.PI;
    const tint = palettes[Math.floor(rand() * palettes.length)];
    if (!distant) {
      block(x, z, 0.55 * k, 0.55 * k);
      contact(x, -0.04, z, 3.8 * k, 3.9 * k);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + phase;
        branch(
          root.clone().lerp(base, 0.2 + rand() * 0.38),
          new T.Vector3(
            x + Math.sin(a) * k * 0.62,
            -0.08,
            z + Math.cos(a) * k * 0.62,
          ),
          0.135 * k,
          0.04 * k,
        );
      }
    }
    const tone = variation() > 0.5 ? "#908572" : "#a59a89";
    limb(
      [base, root, fork, tip],
      [0.34 * k, 0.22 * k, 0.171 * k, 0.038 * k],
      tone,
    );
    for (let i = 0; i < (distant ? 4 : 7); i++) {
      const a = i * 2.4 + phase,
        dx = Math.sin(a) * k,
        dz = Math.cos(a) * k;
      const split = fork.clone().lerp(tip, i * 0.097);
      const elbow = split
        .clone()
        .add(
          new T.Vector3(
            dx * (0.55 + variation() * 0.55),
            k * (0.33 + 0.68 * rand()),
            dz * (0.6 + variation() * 0.49),
          ),
        );
      const end = elbow
        .clone()
        .add(
          new T.Vector3(
            dx * 0.67 + (0.5 - rand()) * 0.4,
            k * (0.72 + rand() * 0.43),
            dz * 0.67,
          ),
        );
      if (distant) branch(split, end, 0.102 * k, 0.021 * k);
      else
        limb(
          [split, elbow, end],
          [(0.123 - i * 0.007) * k, 0.071 * k, 0.019 * k],
          tone,
        );
      if (!distant) {
        const twig = elbow
          .clone()
          .add(
            new T.Vector3(
              dz * 0.71 + dx * 0.32,
              0.81 * k,
              -dx * 0.71 + dz * 0.32,
            ),
          );
        branch(elbow, twig, 0.054 * k, 0.012 * k);
        crown(twig, 0.61 * k, 0.9, tint, 7);
        const mid = elbow.clone().lerp(end, 0.66);
        for (let j = 0; j < 3; j++) {
          const ray = a + j * 2.39;
          const bud = end
            .clone()
            .add(
              new T.Vector3(
                0.52 * k * Math.cos(ray),
                (0.02 + variation() * 0.49) * k,
                0.52 * k * Math.sin(ray),
              ),
            );
          branch(mid, bud, 0.026 * k, 0.006 * k);
        }
      }
      crown(
        end,
        (distant ? 1.67 : 1.04 + rand() * 0.31) * k,
        1.03,
        tint,
        distant ? 8 : 17,
      );
    }
    crown(tip, 1.54 * k, 1.14, tint, distant ? 10 : 21);
  }
  for (const [x, z, k] of [
    [-5, -19, 1.34],
    [-11.75, -24.4, 1.22],
    [5.3, -25.1, 1.17],
    [-7, -32.1, 1.04],
    [9, -32, 1.06],
  ])
    tree(x, z, k);
  for (const s of [-1, 1]) {
    tree(s > 0 ? 15.8 : -14.86, s > 0 ? -19 : -17, 1.04 + rand() * 0.3);
    for (const z of [-26.1, -31.6]) tree(14.86 * s, z, 1.04 + rand() * 0.3);
    for (let i = 0; i < 7; i++)
      tree(s * (20 + rand() * 3), -9 - 5 * i, 1 + rand() * 0.86, true);
    for (let j = 0; j < 20; j++)
      crown(
        new T.Vector3(17.79 * s, 0.67, -9 - j * 1.3),
        1.16,
        0.83 + rand() * 0.6,
        "#82a956",
        9,
      );
  }
  for (let j = -16; j <= 16; j += 4)
    tree(j, -37 - rand() * 3, 1.1 + rand() * 0.65, true);
  for (let j = -18; j <= 18; j += 1.3)
    crown(
      new T.Vector3(j, 0.67, -34.7),
      1.28,
      0.72 + rand() * 0.41,
      "#7da162",
      10,
    );
}
