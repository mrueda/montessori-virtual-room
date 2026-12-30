import type { ProjectId } from "../src/content/en/community";
import type { MaterialId } from "../src/domain/material";
import type { Region, Portal } from "./school/layout";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { art, grain, randomSequence, shade, viewOutside } from "./textures";
export type PointId =
  | "upper-link"
  | "class-guide"
  | "luca"
  | "bookshelf"
  | "rabbits"
  | "planting"
  | Portal
  | ProjectId
  | MaterialId
  | `guide-${number}`
  | "science-lab";

const outlooks = {
  "classroom-yard": viewOutside,
  "upper-yard": () => viewOutside("upper-yard"),
  "upper-entrance": () => viewOutside("upper-entrance"),
};
export type Outlook = keyof typeof outlooks;
export function createFinishes() {
  const wood = grain(),
    cloth = grain(true),
    shadow = shade();
  // Keep the expensive painted surfaces lazy. Each factory runs at most once
  // per visit, including when a visitor goes back and forth through a door.
  const paintings = new Map<() => T.Texture, T.Texture>();
  const owned = new Set<T.Texture>([wood, cloth, shadow]);
  function texture(paint: () => T.Texture) {
    if (!paintings.has(paint)) {
      const map = paint();
      owned.add(map);
      paintings.set(paint, map);
    }
    return paintings.get(paint)!;
  }
  return {
    wood,
    cloth,
    shadow,
    texture,
    outside: (outlook: Outlook = "classroom-yard") =>
      texture(outlooks[outlook]),
    dispose() {
      owned.forEach((map) => map.dispose());
      owned.clear();
      paintings.clear();
    },
    owns(texture: T.Texture) {
      return owned.has(texture);
    },
  };
}
export type Finishes = ReturnType<typeof createFinishes>;

export const roomTints = {
  "0-18m": "#ac825b",
  "18m-3y": "#50837d",
  "3-6y": "#5d7758",
  "6-9y": "#456979",
  "9-12y": "#926247",
  "12-18y": "#385f5b",
};

// Dimensions are in metres. Only wrapped, tileable timber uses this mapping.
export function timberGrain(
  geometry: T.BufferGeometry,
  axis: 0 | 1 | 2,
  x: number,
  y: number,
  z: number,
) {
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const along = position.getComponent(i, axis);
    const across =
      position.getComponent(i, (axis + 1) % 3) +
      position.getComponent(i, (axis + 2) % 3);
    uv.setXY(
      i,
      along * 0.5 + x * 0.35 + z * 0.43,
      across * 0.8 + y * 0.77 + x * 0.17,
    );
  }
}

// Every floorboard is the same species and finish. Vary where it was cut
// from the stock, keeping the grain at the same scale along every board.
export function floorGrain(plank: T.Mesh, length: number) {
  const { x, z } = plank.position;
  const { uv } = plank.geometry.attributes;
  const u = x * 0.39 + z * 0.57,
    v = x * 0.81 - z * 0.21;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, u + uv.getX(i) * length * 0.37, v + uv.getY(i) * 0.245);
}

export function schoolFloor(
  box: Space["box"],
  wood: T.Texture,
  left: number,
  right: number,
  back: number,
  front: number,
  y = 0,
) {
  const rand = randomSequence(321);
  const count = Math.round((right - left) / 0.2),
    width = (right - left) / count;
  const colors = ["#bc906b", "#bf9572", "#cfa782", "#c59a74", "#b68c66"];
  for (let i = 0; i < count; i++) {
    const x = left + (i + 0.5) * width;
    for (let z = back; z < front - 0.003;) {
      const length = Math.min(
        front - z,
        z === back ? 0.52 + rand() * 1.7 : 1.75 + rand() * 0.95,
      );
      const plank = box(
        x,
        y - 0.018,
        z + length / 2,
        length - 0.002,
        0.036,
        width - 0.001,
        colors[Math.floor(rand() * colors.length)],
        wood,
      );
      plank.rotation.y = Math.PI / 2;
      floorGrain(plank, length);
      z += length;
    }
  }
}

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
  const birch = "#dca969";
  const board = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = birch,
    r = 0.008,
  ) => {
    const plank = box(x, y, z, w, h, d, color, wood, r);
    timberGrain(
      plank.geometry,
      h > Math.max(w, d) ? 1 : d > w ? 2 : 0,
      x,
      y,
      z,
    );
    return plank;
  };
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
    opacity: 0.76,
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
          const baked = g.attributes.color;
          const tint = m.material.color;
          for (let i = 0; i < color.length; i += 3) {
            color[i] = tint.r * (baked?.getX(i / 3) ?? 1);
            color[i + 1] = tint.g * (baked?.getY(i / 3) ?? 1);
            color[i + 2] = tint.b * (baked?.getZ(i / 3) ?? 1);
          }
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
          ? material.map === wood
            ? new T.MeshStandardMaterial({
                map: wood,
                roughness: 0.72,
                roughnessMap: wood,
                vertexColors: true,
              })
            : new T.MeshLambertMaterial({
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
    scene,
    mesh,
    surface,
    board,
    box,
    cyl,
    oval,
    shadeMat,
    contact,
    frame,
    target,
    block,
    hits,
    obstacles,
    rand,
    finish,
  };
}
export type Space = ReturnType<typeof buildSpace>;
