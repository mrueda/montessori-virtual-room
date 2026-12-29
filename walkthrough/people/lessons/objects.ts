import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { paint, shade } from "../../textures";

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export function group(parent: T.Object3D, name: string, at = v()) {
  const obj = new T.Group();
  obj.name = name;
  obj.position.copy(at);
  parent.add(obj);
  return obj;
}

export function finish(
  color: string,
  map: T.Texture | null = null,
  roughness = 0.63,
) {
  return new T.MeshStandardMaterial({ color, map, roughness });
}

export function mesh(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  surface: T.Material | string,
  at = v(),
) {
  const obj = new T.Mesh(
    geometry,
    typeof surface === "string" ? finish(surface) : surface,
  );
  obj.position.copy(at);
  obj.receiveShadow = true;
  parent.add(obj);
  return obj;
}

export function block(
  parent: T.Object3D,
  w: number,
  h: number,
  d: number,
  surface: T.Material | string,
  at = v(),
  r = 0.0015,
) {
  const geo = r
    ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 3, h / 3, d / 3))
    : new T.BoxGeometry(w, h, d);
  return mesh(parent, geo, surface, at);
}

export function disk(
  parent: T.Object3D,
  r: number,
  thickness: number,
  surface: T.Material | string,
  at = v(),
) {
  return mesh(parent, new T.CylinderGeometry(r, r, thickness, 40), surface, at);
}

export function pottery(
  parent: T.Object3D,
  profile: [number, number][],
  color: string,
  at = v(),
) {
  const geo = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    64,
  );
  const glaze = finish(color, null, 0.27);
  glaze.side = T.DoubleSide;
  return mesh(parent, geo, glaze, at);
}

export function print(
  parent: T.Object3D,
  w: number,
  d: number,
  at: T.Vector3,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const aspect = w / d;
  const map = paint(384, Math.min(768, Math.round(384 / aspect)), (c) => {
    c.scale(c.canvas.width / 384, c.canvas.height / 384);
    draw(c);
  });
  const ink = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.02,
  });
  const label = mesh(
    parent,
    new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2),
    ink,
    at,
  );
  label.renderOrder = 2;
  return label;
}
export function label(
  parent: T.Object3D,
  value: string | number,
  size: number,
  at: T.Vector3,
  color = "#263a31",
) {
  const width = Math.max(1, String(value).length * 0.68);
  return print(parent, size * width, size, at, (c) => {
    c.fillStyle = color;
    c.font = "600 312px Arial, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.scale(1 / width, 1);
    c.fillText(String(value), 192 * width, 207);
  });
}

export function contacts(parent: T.Group) {
  const map = shade();
  const geometry = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  return (width: number, depth: number, level = 0, baseOpacity = 0.78) => {
    const material = new T.MeshBasicMaterial({
      map,
      depthWrite: false,
      transparent: true,
    });
    const shadow = new T.Mesh(geometry, material);
    shadow.position.y = level + 0.00028;
    shadow.renderOrder = -1;
    parent.add(shadow);
    // A soft penumbra grows as a piece moves away from the work surface.
    return (at: T.Vector3, gap = 0, yaw = 0) => {
      const height = Math.max(0, gap);
      const spread = height * 0.9;
      shadow.position.x = at.x + height * 0.13;
      shadow.position.z = at.z - height * 0.05;
      shadow.rotation.y = yaw;
      shadow.scale.set(width + spread, 1, depth + spread);
      material.opacity = baseOpacity / (1 + height * 34);
      shadow.visible = material.opacity > 0.015;
    };
  };
}
