import * as T from "three";
import { paint, randomSequence } from "../textures";
import type { Finishes, Space } from "../architecture";

// The same small texture is used for both sides of each curved leaf.
function leafTexture() {
  return paint(128, 256, (c) => {
    const tint = c.createLinearGradient(0, 0, 85, 200);
    tint.addColorStop(0, "#ecedbe");
    tint.addColorStop(0.4, "#fffde6");
    tint.addColorStop(1, "#aeb397");
    c.fillStyle = tint;
    c.fillRect(0, 0, 128, 256);
    c.strokeStyle = "#f1eea66b";
    c.lineWidth = 2;
    for (let i = 0; i < 11; i++)
      for (const dir of [-1, 1]) {
        const y = 255 - i * 22;
        c.beginPath();
        c.moveTo(64, y);
        c.quadraticCurveTo(64 + 18 * dir, y - 6, 64 + 65 * dir, y - 45);
        c.stroke();
      }
    c.fillStyle = "#f4ffa57a";
    c.fillRect(62, 0, 4, 256);
  });
}

function blade() {
  const leaf = new T.PlaneGeometry(1, 1, 4, 8);
  const position = leaf.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i),
      v = position.getY(i) + 0.5;
    const spread = 0.01 + Math.sin(v * Math.PI) ** 0.78;
    position.setXYZ(
      i,
      u * spread,
      v,
      0.12 * Math.sin(v * Math.PI) - 0.29 * u * u * spread - 0.22 * v * v,
    );
  }
  leaf.computeVertexNormals();
  return leaf;
}

export function housePlants(space: Space, finishes: Finishes) {
  const { contact, cyl, mesh } = space;
  const rand = randomSequence(629);
  const surface = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    map: finishes.texture(leafTexture),
    vertexColors: true,
  });
  const palette = ["#5b9145", "#7fa65b", "#396f3d", "#59905a", "#75973e"].map(
    (c) => new T.Color(c),
  );
  const leaf = blade();
  return (x: number, y: number, z: number, size: number, color = "#bc6a45") => {
    const pot = (
      height: number,
      top: number,
      bottom: number,
      h: number,
      tint: string,
    ) => {
      cyl(
        x,
        y + height * size,
        z,
        top * size,
        bottom * size,
        h * size,
        tint,
        undefined,
        24,
      );
    };
    pot(0.008, 0.118, 0.115, 0.016, color);
    pot(0.118, 0.133, 0.097, 0.225, color);
    pot(0.21, 0.144, 0.146, 0.05, color);
    pot(0.236, 0.13, 0.132, 0.007, "#573f29");
    contact(x, y, z, 0.49 * size, 0.52 * size);
    const count = size > 1 ? 18 : 12;
    const offset = rand() * 6.28;
    for (let i = 0; i < count; i++) {
      const a = offset + i * 2.4;
      const t = (i + rand()) / count;
      const h = (0.32 + 0.34 * t + rand() * 0.067) * size;
      const r = (0.158 - 0.123 * t + rand() * 0.05) * size;
      const dx = Math.cos(a) * r,
        dz = Math.sin(a) * r;
      const stem = cyl(
        x + dx * 0.5,
        y + (0.24 * size + h) * 0.5,
        z + dz * 0.5,
        0.0038 * size,
        0.006 * size,
        Math.hypot(r, h - 0.24 * size),
        "#698142",
        undefined,
        5,
      );
      stem.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(dx, h - 0.24 * size, dz).normalize(),
      );
      const g = leaf.clone();
      const colors = new Float32Array(g.attributes.position.count * 3);
      for (let j = 0; j < colors.length; j += 3)
        palette[i % 5].toArray(colors, j);
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
      const m = mesh(g, surface, x + dx, y + h, z + dz);
      m.rotation.order = "YXZ";
      m.rotation.set(
        -1.36 + t * 1.04 + rand() * 0.17,
        -Math.PI / 2 - a,
        rand() * 0.48 - 0.24,
      );
      const length = (0.21 + rand() * 0.135) * size;
      m.scale.set(length * (0.35 + rand() * 0.29), length, length);
    }
  };
}
