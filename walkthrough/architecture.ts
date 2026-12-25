import type { ProjectId } from "../src/content/en/community";
import type { MaterialId } from "../src/domain/material";
import type { Region, Portal } from "./school/layout";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { art, grain, randomSequence, shade, viewOutside } from "./textures";
export type PointId =
  Portal | ProjectId | MaterialId | `guide-${number}` | "science-lab";

export function createFinishes() {
  const wood = grain(),
    cloth = grain(true),
    shadow = shade();
  let garden: T.Texture | undefined;
  return {
    wood,
    cloth,
    shadow,
    outside: () => (garden ??= viewOutside()),
    dispose() {
      wood.dispose();
      cloth.dispose();
      shadow.dispose();
      garden?.dispose();
    },
    owns(texture: T.Texture) {
      return (
        texture === wood ||
        texture === cloth ||
        texture === shadow ||
        texture === garden
      );
    },
  };
}
export type Finishes = ReturnType<typeof createFinishes>;

export const roomTints = {
  "0-18m": "#c7af91",
  "18m-3y": "#9eb7b4",
  "3-6y": "#9da883",
  "6-9y": "#86a2ad",
  "9-12y": "#a08269",
  "12-18y": "#68867e",
};

export function buildSpace(scene: T.Scene, finishes: Finishes) {
  const rand = randomSequence(987);
  const { wood, shadow } = finishes;
  const prints = new Map<Parameters<typeof art>[0], T.CanvasTexture>();
  const materials = new Map<string, T.Material>();
  const staticMesh = new T.Group();
  scene.add(staticMesh);
  const hits: T.Mesh[] = [];
  const obstacles: Region[] = [];
  const target = (
    id: PointId,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const mesh = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial({ visible: false }),
    );
    mesh.position.set(x, y, z);
    mesh.userData.id = id;
    hits.push(mesh);
    scene.add(mesh);
    return mesh;
  };
  const block = (x: number, z: number, w: number, d: number) => {
    const r = 0.18;
    obstacles.push({
      minX: x - w / 2 - r,
      maxX: x + w / 2 + r,
      minZ: z - d / 2 - r,
      maxZ: z + d / 2 + r,
    });
  };
  const surface = (color: string, map?: T.Texture) => {
    const key = color + (map?.uuid || "");
    if (!materials.has(key))
      materials.set(
        key,
        new T.MeshStandardMaterial({
          color,
          map: map ?? null,
          roughness: 0.82,
        }),
      );
    return materials.get(key)!;
  };
  const mesh = (
    geometry: T.BufferGeometry,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    parent: T.Object3D = staticMesh,
  ) => {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    map?: T.Texture,
    round = 0,
    parent: T.Object3D = staticMesh,
  ) {
    const geometry = round
      ? new RoundedBoxGeometry(w, h, d, 1, round)
      : new T.BoxGeometry(w, h, d);
    return mesh(geometry, surface(color, map), x, y, z, parent);
  }
  const birch = "#eac18a";
  const board = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = birch,
    r = 0.008,
  ) => box(x, y, z, w, h, d, color, wood, r);
  const cyl = (
    x: number,
    y: number,
    z: number,
    top: number,
    bottom: number,
    h: number,
    col: string,
    map?: T.Texture,
    count = 32,
  ) =>
    mesh(
      new T.CylinderGeometry(top, bottom, h, count),
      surface(col, map),
      x,
      y,
      z,
    );
  const oval = (
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    col: string,
  ) => {
    const m = mesh(new T.SphereGeometry(1, 12, 8), surface(col), x, y, z);
    m.scale.set(a, b, c);
    return m;
  };
  const shadeMat = new T.MeshBasicMaterial({
    map: shadow,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
  });
  function contact(x: number, y: number, z: number, w: number, d: number) {
    const m = mesh(new T.PlaneGeometry(w, d), shadeMat, x, y + 0.002, z);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = false;
    m.receiveShadow = false;
    return m;
  }
  function frame(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    kind: Parameters<typeof art>[0],
    rot = 0,
  ) {
    const trim = board(x, y, z, w, h, 0.056, "#a16c46", 0.006);
    trim.rotation.y = rot;
    if (!prints.has(kind)) prints.set(kind, art(kind));
    const print = mesh(
      new T.PlaneGeometry(w - 0.047, h - 0.047),
      surface("#ffffff", prints.get(kind)),
      x + Math.sin(rot) * 0.03,
      y,
      z + Math.cos(rot) * 0.03,
    );
    print.rotation.y = rot;
  }
  function plant(
    x: number,
    y: number,
    z: number,
    size: number,
    color = "#c6784d",
  ) {
    cyl(x, y + 0.12 * size, z, 0.133 * size, 0.099 * size, 0.24 * size, color);
    cyl(x, y + 0.21 * size, z, 0.145 * size, 0.145 * size, 0.05 * size, color);
    cyl(
      x,
      y + 0.24 * size,
      z,
      0.125 * size,
      0.125 * size,
      0.009 * size,
      "#604834",
    );
    contact(x, y, z, 0.46 * size, 0.5 * size);
    for (let i = 0; i < 18; i++) {
      const angle = i * 2.4,
        radius = 0.05 + rand() * 0.22,
        height = 0.16 + rand() * 0.46;
      const dx = Math.cos(angle) * radius,
        dz = Math.sin(angle) * radius;
      const stem = cyl(
        x + dx * size * 0.48,
        y + (0.24 + height * 0.48) * size,
        z + dz * size * 0.48,
        0.0045 * size,
        0.0045 * size,
        Math.hypot(radius, height) * size,
        "#53753e",
        undefined,
        6,
      );
      stem.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(dx, height, dz).normalize(),
      );
      const leaf = oval(
        x + dx * size,
        y + (0.24 + height) * size,
        z + dz * size,
        0.068 * size,
        0.14 * size,
        0.023 * size,
        ["#568158", "#3d7049", "#799349", "#86a668", "#496431"][i % 5],
      );
      leaf.rotation.order = "YXZ";
      leaf.rotation.y = 1.57 - angle;
      leaf.rotation.x = 0.45 + rand();
    }
  }

  function finish(sectorSize = 3) {
    // Batch the stationary geometry by material to keep the room affordable on tablets.
    staticMesh.updateMatrixWorld(true);
    const batches = new Map<string, T.Mesh[]>();
    for (const item of staticMesh.children) {
      const m = item as T.Mesh<T.BufferGeometry, T.Material>;
      // Bake tint into vertices so every wood shade can share one draw call.
      const material = m.material;
      // Separate distant parts of the room so a close-up can cull whole shelves.
      const sector =
        Math.floor(m.position.x / sectorSize) +
        "," +
        Math.floor(m.position.z / sectorSize);
      const id =
        (material instanceof T.MeshStandardMaterial
          ? "standard:" + (material.map?.uuid ?? "solid")
          : material.uuid) +
        String(m.castShadow) +
        String(m.receiveShadow) +
        sector;
      if (!batches.has(id)) batches.set(id, []);
      batches.get(id)!.push(m);
    }
    for (const batch of batches.values()) {
      const geometries = batch.map((m) => {
        const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
        if (m.material instanceof T.MeshStandardMaterial) {
          const color = new Float32Array(g.attributes.position.count * 3);
          for (let i = 0; i < color.length; i += 3)
            m.material.color.toArray(color, i);
          g.setAttribute("color", new T.BufferAttribute(color, 3));
        }
        g.applyMatrix4(m.matrixWorld);
        return g;
      });
      const combined = mergeGeometries(geometries);
      const material = batch[0].material;
      const object = new T.Mesh(
        combined,
        material instanceof T.MeshStandardMaterial
          ? new T.MeshLambertMaterial({
              map: material.map,
              vertexColors: true,
            })
          : material,
      );
      object.matrixAutoUpdate = false;
      object.castShadow = batch[0].castShadow;
      object.receiveShadow = batch[0].receiveShadow;
      scene.add(object);
      for (const geo of geometries) geo.dispose();
      for (const child of batch) child.geometry.dispose();
    }
    scene.remove(staticMesh);
  }
  return {
    mesh,
    surface,
    board,
    box,
    cyl,
    oval,
    shadeMat,
    contact,
    frame,
    plant,
    target,
    block,
    hits,
    obstacles,
    rand,
    finish,
  };
}
export type Space = ReturnType<typeof buildSpace>;
