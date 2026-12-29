import * as T from "three";
import type { Space, Finishes } from "../architecture";
import { randomSequence } from "../textures";
import { lawnTexture, limestone, skyTexture } from "./gardenTextures";

// World-space UVs keep the stone and grass at the same scale on long
// paths, individual pavers and the terrace.
function tiled(m: T.Mesh, metres: number) {
  const { position, uv } = m.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(
      i,
      (position.getX(i) + m.position.x) / metres,
      (position.getZ(i) + m.position.z) / metres,
    );
  }
  m.castShadow = false;
}

export function skyDome(space: Space, finishes: Finishes, z: number) {
  const sky = new T.Mesh(
    new T.SphereGeometry(66, 48, 32),
    new T.MeshBasicMaterial({
      name: "Sky",
      map: finishes.texture(skyTexture),
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  sky.position.set(0, 0, z);
  sky.renderOrder = 10;
  space.scene.add(sky);
}

export function grounds(space: Space, finishes: Finishes) {
  const { box, cyl, mesh } = space;
  const rand = randomSequence(742);
  const stone = finishes.texture(limestone);
  const grass = finishes.texture(lawnTexture);
  skyDome(space, finishes, -18);
  // A continuous surface outside the fence carries the orchard to the horizon.
  tiled(box(0, -0.17, -22, 96, 0.26, 80, "#edf7db", grass), 3.4);
  const grout = box(0, -0.04, -11.5, 34, 0.052, 6, "#957f6d");
  grout.castShadow = false;
  for (let i = 0; i < 34; i++)
    for (let j = 0; j < 6; j++) {
      const m = box(
        i - 16.5,
        -0.016,
        -9 - j,
        0.989,
        0.032,
        0.989,
        ["#ecdcca", "#f2e7dc", "#efe3d5", "#ecd9c9"][Math.floor(rand() * 4)],
        stone,
      );
      tiled(m, 2);
    }
  for (const x of [-8, 8]) {
    tiled(box(x, -0.026, -21.8, 2, 0.046, 14.6, "#d1ae80", stone), 1.4);
    for (let i = 0; i < 29; i++)
      for (const d of [-1, 1]) {
        tiled(
          box(
            x + d,
            -0.001,
            -14.75 - i * 0.5,
            0.135,
            0.064,
            0.491,
            i % 3 ? "#b38b73" : "#bc9c85",
            stone,
          ),
          1,
        );
      }
  }
  tiled(box(0, -0.024, -30, 18, 0.05, 1.82, "#d1ae80", stone), 1.4);
  // The stones wind gently through the lawn to the potting house.
  for (let i = 0; i < 21; i++) {
    const x = Math.sin(i * 0.32) * 1.12,
      z = -14.89 - i * 0.679;
    const rock = cyl(
      x,
      -0.045,
      z,
      0.31,
      0.33,
      0.079,
      i % 4 ? "#ecd9bd" : "#d6c6ab",
      stone,
      12,
    );
    rock.scale.x = 1.48 + rand() * 0.54;
    rock.rotation.y = rand() * 0.5 - 0.25;
    const { position, uv } = rock.geometry.attributes;
    for (let n = 0; n < position.count; n++) {
      const px = position.getX(n),
        pz = position.getZ(n);
      const a = Math.atan2(px, pz);
      const k =
        1 +
        0.09 * Math.sin(3 * a + i * 0.49) +
        0.076 * Math.cos(5 * a - i * 0.8);
      position.setX(n, px * k);
      position.setZ(n, pz * k);
      uv.setXY(n, px + x * 0.24, pz + z * 0.37);
    }
    space.contact(x, -0.04, z, 1.77, 1.02);
  }
  // Individually shaded blades show the scale of the ground at close range.
  const positions: number[] = [],
    colors: number[] = [];
  const base = new T.Color("#4b712f"),
    tip = new T.Color("#a5bf64");
  for (let n = 0; n < 5800; n++) {
    const x = rand() * 33 - 16.5,
      z = -14.58 - rand() * 18.76;
    if (
      (Math.abs(Math.abs(x) - 8) < 1.07 && z > -31) ||
      (Math.abs(x) < 9 && Math.abs(z + 30) < 1) ||
      (Math.abs(x) < 2.9 && z < -28)
    )
      continue;
    if (Math.abs(x - Math.sin((-14.89 - z) * 0.47) * 1.12) < 0.69 && z > -28.9)
      continue;
    const size = 0.04 + rand() * (Math.abs(x) > 9 ? 0.125 : 0.056);
    for (let j = 0; j < 3; j++) {
      const angle = rand() * Math.PI * 2;
      const a = Math.sin(angle) * 0.012,
        b = Math.cos(angle) * 0.012;
      const h = size * (0.35 + rand() * 0.65);
      positions.push(
        x + a,
        -0.043,
        z + b,
        x - a,
        -0.043,
        z - b,
        x + b * 4,
        h - 0.041,
        z - a * 4,
      );
      colors.push(
        base.r,
        base.g,
        base.b,
        base.r,
        base.g,
        base.b,
        tip.r,
        tip.g,
        tip.b,
      );
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const blades = mesh(
    geo,
    new T.MeshBasicMaterial({
      name: "Meadow",
      vertexColors: true,
      side: T.DoubleSide,
    }),
    0,
    0,
    0,
  );
  blades.castShadow = false;
  blades.receiveShadow = false;
}
