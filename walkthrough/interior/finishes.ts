import * as T from "three";
import type { Space, Finishes, Outlook } from "../architecture";
import type { AgeGroupId } from "../../src/domain/material";
import { paint, randomSequence } from "../textures";

// The window panorama is generated from the same campus as the walkable
// yard, using scripts/render-yard.mjs. Load it once per visit and keep the
// classroom interactive during decoding. No outdoor geometry is rendered.
const gardens = new WeakMap<T.Texture, Promise<void>>();
export function loadPanorama(
  finishes: Finishes,
  outlook: Outlook = "classroom-yard",
): Promise<void> {
  const outside = finishes.outside(outlook);
  if (!gardens.has(outside)) {
    const photo = new Image();
    photo.src = import.meta.env.BASE_URL + "assets/" + outlook + ".webp";
    gardens.set(
      outside,
      photo
        .decode()
        .then(() => {
          if (!finishes.owns(outside)) return;
          // WebGL allocates texture storage at the first image size. Release
          // the small placeholder before uploading the full panorama.
          outside.dispose();
          outside.image = photo;
          outside.needsUpdate = true;
        })
        .catch(() => {
          /* The procedural panorama remains available offline. */
        }),
    );
  }
  return gardens.get(outside)!;
}

export function gardenView(
  { mesh }: Space,
  finishes: Finishes,
  redraw: () => void,
) {
  const outside = finishes.outside();
  void loadPanorama(finishes).then(redraw);
  const hemisphere = new T.SphereGeometry(12, 64, 32, -Math.PI / 2, Math.PI);
  const uv = hemisphere.attributes.uv;
  // Looking out of the west wall, the pergola belongs on the left.
  // Remap the central 120° to the panorama, extending sky to the zenith.
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, 1 - uv.getX(i), 0.5 + (uv.getY(i) - 0.5) * 1.5);
  }
  const windowView = mesh(
    hemisphere,
    new T.MeshBasicMaterial({ map: outside, side: T.BackSide }),
    -4.15,
    1.32,
    -0.06,
  );
  windowView.receiveShadow = windowView.castShadow = false;

  // Distant orchard leaves interrupt the otherwise straight bands of
  // sunlight. They are present only when rendering the cached shadow map.
  const foliage = mesh(
    new T.PlaneGeometry(7.5, 2.45),
    new T.MeshBasicMaterial({
      map: finishes.texture(orchardShade),
      side: T.DoubleSide,
      alphaTest: 0.42,
      depthWrite: false,
      colorWrite: false,
    }),
    -4.6,
    2.16,
    1.1,
  );
  foliage.rotation.y = Math.PI / 2;
  foliage.receiveShadow = false;
}

function orchardShade() {
  const rand = randomSequence(812);
  return paint(768, 256, (c) => {
    for (const [x, y] of [
      [26, 29],
      [156, 1],
      [342, -42],
      [450, 19],
      [507, 21],
      [726, 42],
    ]) {
      for (let i = 0; i < 130; i++) {
        const a = rand() * Math.PI * 2,
          r = rand() ** 0.65;
        const u = x + Math.sin(a) * r * 84,
          v = y + Math.cos(a) * r * 91;
        c.beginPath();
        c.ellipse(
          u,
          v,
          1.4 + rand() * 2.2,
          3 + rand() * 3.5,
          rand() * 3.14,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
    }
  });
}

export function shelfBacking() {
  return paint(384, 192, (c) => {
    const shade = c.createLinearGradient(0, 0, 0, 192);
    for (const t of [0, 0.5]) {
      shade.addColorStop(t, "#a9937c");
      shade.addColorStop(t + 0.19, "#e6d2bd");
      shade.addColorStop(t + 0.38, "#ffebd4");
      shade.addColorStop(t + 0.49, "#d9b793");
    }
    c.fillStyle = shade;
    c.fillRect(0, 0, 384, 192);
    const rand = randomSequence(2593);
    for (let i = 0; i < 180; i++) {
      c.fillStyle = i % 3 ? "#ffdcca38" : "#70402221";
      c.fillRect(0, rand() * 192, 384, rand() + 0.4);
    }
    const edge = c.createLinearGradient(0, 0, 384, 0);
    edge.addColorStop(0, "#55382063");
    edge.addColorStop(0.13, "#55382000");
    edge.addColorStop(0.87, "#55382000");
    edge.addColorStop(1, "#55382063");
    c.fillStyle = edge;
    c.fillRect(0, 0, 384, 192);
  });
}

export function frostedMirror() {
  return paint(384, 256, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, "#b7d1d1");
    sky.addColorStop(0.56, "#d6e0d9");
    sky.addColorStop(0.89, "#e9dfcb");
    sky.addColorStop(1, "#c2cac5");
    c.fillStyle = sky;
    c.fillRect(0, 0, 384, 256);
    c.transform(1, 0, -0.8, 1, 0, 0);
    for (const x of [115, 174, 373, 438]) {
      c.fillStyle = "#ffffffe0";
      c.globalAlpha = 0.22;
      c.fillRect(x, 0, x === 115 || x === 373 ? 45 : 9, 256);
    }
  });
}

function roomEdge() {
  return paint(32, 128, (c) => {
    const occlusion = c.createLinearGradient(0, 0, 0, 128);
    occlusion.addColorStop(0, "#4f2c177d");
    occlusion.addColorStop(0.32, "#4f2c1729");
    occlusion.addColorStop(1, "#4f2c1700");
    c.fillStyle = occlusion;
    c.fillRect(0, 0, 32, 128);
  });
}

export function finishInterior(
  { mesh, contact }: Space,
  finishes: Finishes,
  age: AgeGroupId,
) {
  // Ground the room and furniture without a full-frame ambient occlusion
  // pass on mobile. Directional shadows still come from the window frames.
  const mat = new T.MeshBasicMaterial({
    map: finishes.texture(roomEdge),
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
  });
  for (const dir of [-1, 1]) {
    for (const axis of [0, 1]) {
      const x = axis === 0 ? 0 : 3.98 * dir;
      const z = axis === 0 ? 0.8 + dir * 3.76 : 0.8;
      const edge = mesh(
        new T.PlaneGeometry(axis === 0 ? 8.3 : 8, 0.48),
        mat,
        x,
        0.001,
        z,
      );
      edge.rotation.set(
        -Math.PI / 2,
        0,
        (axis === 0 ? 1 : 1.5) * Math.PI + (dir === 1 ? 0 : Math.PI),
      );
      edge.castShadow = edge.receiveShadow = false;
    }
  }
  if (age === "0-18m") contact(2.5, 0.029, -1.89, 1.85, 1.65);
  if (age === "18m-3y")
    for (const x of [-2.87, -1.99]) contact(x, 0.029, -0.62, 1.08, 0.97);
}
