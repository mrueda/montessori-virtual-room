import * as T from "three";
import type { Finishes, Space } from "../architecture";
import { paint, viewOutside } from "../textures";

// Baked at (0, 1.54, 8.64) from the entrance scene with the moving door
// leaves hidden. As in scripts/render-yard.mjs, sample a cube camera over
// a hemisphere, here 180° x 180° facing +Z with +X on the left. Concentrate
// the WebP's resolution around the garden path with the same angular curve.
function angle(uv: number) {
  const t = uv * 2 - 1;
  return (t * (0.56 + 0.44 * t * t) * Math.PI) / 2;
}

const gardens = new WeakMap<T.Texture, Promise<void>>();
function gardenTexture() {
  const map = viewOutside();
  const photo = new Image();
  photo.src = import.meta.env.BASE_URL + "assets/entrance-garden.webp";
  gardens.set(
    map,
    photo
      .decode()
      .then(() => {
        map.dispose();
        map.image = photo;
        map.needsUpdate = true;
      })
      .catch(() => {
        // Leave the procedural landscape in place when offline.
      }),
  );
  return map;
}

function sunlight() {
  return paint(128, 96, (c) => {
    const glow = c.createRadialGradient(64, 0, 9, 64, 0, 71);
    glow.addColorStop(0, "#ffefc9");
    glow.addColorStop(0.72, "#fff2bb5f");
    glow.addColorStop(1, "#fff3cc00");
    c.fillStyle = glow;
    c.fillRect(0, 0, 128, 96);
  });
}

export function porch(
  { scene, hits }: Space,
  finishes: Finishes,
  redraw: () => void,
) {
  const hinge = hits.find((hit) => hit.userData.id === "front-exit")?.userData
    .hinge as T.Group | undefined;
  if (!hinge) return;
  const map = finishes.texture(gardenTexture);
  void gardens.get(map)?.then(redraw);
  const garden = new T.Group();
  scene.add(garden);

  // Wrap a grid around the opening. Project its lower edge onto the
  // paving so tile joints stay level when the camera is off centre.
  const hemisphere = new T.PlaneGeometry(1, 1, 42, 30);
  const { position, uv } = hemisphere.attributes;
  for (let i = 0; i < position.count; i++) {
    const yaw = angle(uv.getX(i)),
      pitch = angle(uv.getY(i));
    const y = Math.sin(pitch);
    const distance = Math.min(7.5, y < 0 ? -1.534 / y : 1.92 / y);
    const radius = distance * Math.cos(pitch);
    position.setXYZ(
      i,
      -Math.sin(yaw) * radius,
      y * distance,
      Math.cos(yaw) * radius,
    );
  }
  const view = new T.Mesh(
    hemisphere,
    new T.MeshBasicMaterial({ map, fog: false }),
  );
  view.position.set(0, 1.54, 8.64);
  garden.add(view);
  const glow = new T.Mesh(
    new T.PlaneGeometry(3.21, 1.98),
    new T.MeshBasicMaterial({
      map: finishes.texture(sunlight),
      transparent: true,
      depthWrite: false,
    }),
  );
  glow.position.set(0, 0.026, 7.53);
  glow.rotation.x = -Math.PI / 2;
  glow.rotation.z = Math.PI;
  garden.add(glow);

  // Keep the preview out of the campus batches and draw it only while
  // the opening exposes the garden. There is no separate animation loop.
  garden.visible = false;
  const before = scene.onBeforeRender;
  scene.onBeforeRender = function (...args) {
    before.apply(this, args);
    const opening = Math.abs(Math.sin(hinge.rotation.y));
    garden.visible = opening > 0;
    glow.material.opacity = 0.35 * opening;
    glow.scale.x = opening;
  };
}
