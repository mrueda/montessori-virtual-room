import * as T from "three";

// A vertical slice of the cylindrical pitcher, in metres above its base.
// Integrate circular strips to find the height for this volume and tilt.
// The inside of the spout starts at the edge of the cylindrical opening.
const radius = 0.07,
  bottom = 0.012,
  height = 0.174;
const full = 0.143;
const strips = 48;
const weights = Array.from({ length: strips }, (_, i) => {
  const x = radius * ((2 * (i + 0.5)) / strips - 1);
  return { x, width: Math.sqrt(radius * radius - x * x) };
});
const width = weights.reduce((sum, w) => sum + w.width, 0);
function depth(middle: number, slope: number) {
  let sum = 0;
  for (const w of weights)
    sum += w.width * T.MathUtils.clamp(middle + w.x * slope, 0, height);
  return sum / width;
}

export function lipAngle(fraction: number) {
  let lo = 0,
    hi = 1.558;
  for (let i = 0; i < 13; i++) {
    const angle = (lo + hi) / 2,
      slope = Math.tan(angle);
    if (depth(height - radius * slope, slope) > fraction * full) lo = angle;
    else hi = angle;
  }
  return (lo + hi) / 2;
}

export function waterSurface(parent: T.Group) {
  const geometry = new T.BufferGeometry();
  const positions = new T.Float32BufferAttribute(
    new Float32Array(6 * (strips + 1)),
    3,
  );
  const normals = new T.Float32BufferAttribute(
    new Float32Array(6 * (strips + 1)),
    3,
  );
  geometry.setAttribute("position", positions.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute("normal", normals.setUsage(T.DynamicDrawUsage));
  const indices = [];
  for (let j = 0; j < strips * 2; j += 2)
    indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
  geometry.setIndex(indices);
  const material = new T.MeshStandardMaterial({
    color: "#51a2b9",
    side: T.DoubleSide,
    roughness: 0.19,
  });
  const surface = new T.Mesh(geometry, material);
  surface.name = "Water surface";
  surface.frustumCulled = false;
  parent.add(surface);
  let prev = -1,
    prevAngle = -1;
  return (fraction: number, radians: number) => {
    if (fraction === prev && radians === prevAngle) return;
    prev = fraction;
    prevAngle = radians;
    surface.visible = fraction > 0.001;
    if (!surface.visible) return;
    const slope = Math.tan(radians);
    let lo = -slope * radius,
      hi = height;
    for (let i = 0; i < 13; i++) {
      const h = (lo + hi) * 0.5;
      if (depth(h, slope) < full * fraction) lo = h;
      else hi = h;
    }
    const mid = (hi + lo) / 2;
    const start = slope > 0 ? Math.max(-radius, -mid / slope) : -radius;
    const end = slope > 0 ? Math.min(radius, (height - mid) / slope) : radius;
    const nx = -Math.sin(radians),
      ny = Math.cos(radians);
    for (let i = 0; i <= strips; i++) {
      const x = T.MathUtils.lerp(
        start,
        end,
        0.5 - 0.5 * Math.cos((Math.PI * i) / strips),
      );
      const y = bottom + mid + slope * x;
      const z = Math.sqrt(Math.max(0, radius * radius - x * x));
      positions.setXYZ(i * 2, x, y, -z);
      positions.setXYZ(i * 2 + 1, x, y, z);
      normals.setXYZ(i * 2, nx, ny, 0);
      normals.setXYZ(i * 2 + 1, nx, ny, 0);
    }
    positions.needsUpdate = normals.needsUpdate = true;
  };
}
