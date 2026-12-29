import * as T from "three";
import { shade } from "../textures";

// The room keeps a cached shadow map. Project soft contact patches in
// one draw call, without redrawing the entire room for an animated hand.
export function contactShadows(parent: T.Group, name: string, count: number) {
  const geometry = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(new Float32Array(count * 12), 3);
  const colours = new T.BufferAttribute(
    new Float32Array(count * 16).fill(1),
    4,
  );
  const indices: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i < count * 4; i += 4) {
    indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
    uv.push(0, 0, 1, 0, 0, 1, 1, 1);
  }
  geometry.setIndex(indices);
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("position", vertices.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute("color", colours.setUsage(T.DynamicDrawUsage));
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1.4);
  const shadow = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      map: shade(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.name = name;
  parent.add(shadow);

  function patch(
    index: number,
    centre: T.Vector3,
    along: T.Vector3,
    width: number,
    length: number,
    opacity: number,
    y = -0.002,
  ) {
    for (let i = 0; i < 4; i++) {
      const u = (i & 1 ? 1 : -1) * width;
      const v = (i & 2 ? 1 : -1) * length;
      const j = index * 4 + i;
      vertices.setXYZ(
        j,
        centre.x + along.z * u + along.x * v,
        y,
        centre.z - along.x * u + along.z * v,
      );
      colours.setW(j, opacity);
    }
  }

  function update() {
    vertices.needsUpdate = colours.needsUpdate = true;
  }
  return { patch, update };
}
