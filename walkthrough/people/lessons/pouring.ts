import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import {
  outlines,
  waterPoint,
  type Outline,
  type Point,
} from "../../../src/activities/land-water-forms/geometry";
import { pouringTray, spoutHeight, vessel } from "../../practical";
import { lipAngle, waterSurface } from "../../water";
import { ease, hold, stage } from "./motion";
import { block, finish, group, mesh, v } from "./objects";

const { lerp } = T.MathUtils;
// Pitcher geometry is shared with the interactive tray. Its origin is the
// lip. The handle and fingers describe the same arc around that point.
function handle(pivot: T.Group, scale: number, base: T.Vector3) {
  return v(-0.232, -0.085, 0)
    .applyQuaternion(pivot.quaternion)
    .add(pivot.position)
    .multiplyScalar(scale)
    .add(base);
}

function fallingWater(root: T.Group) {
  const geo = new T.CylinderGeometry(0.0046, 0.0033, 1, 16, 8, true);
  const position = geo.attributes.position;
  const original = position.clone();
  const water = finish("#6dbfd1", null, 0.17);
  water.transparent = true;
  water.opacity = 0.87;
  water.depthWrite = false;
  const stream = mesh(root, geo, water);
  stream.frustumCulled = false;
  stream.name = "Stream";
  const ripple = mesh(
    root,
    new T.TorusGeometry(0.015, 0.0007, 6, 40).rotateX(-Math.PI / 2),
    "#aadfe8",
  );
  ripple.name = "Ripple";
  return (time: number, lip: T.Vector3, height: number, rate: number) => {
    stream.visible = ripple.visible = rate > 0.005;
    if (!stream.visible) return;
    const drop = Math.max(0.002, lip.y - height);
    const flight = Math.sqrt((2 * drop) / 9.81);
    const dx = flight * 0.118;
    for (let i = 0; i < position.count; i++) {
      const progress = 0.5 - original.getY(i);
      const width = rate * (1 + 0.048 * Math.sin(time * 17 - progress * 3));
      position.setXYZ(
        i,
        original.getX(i) * width + dx * progress,
        -drop * progress * progress,
        original.getZ(i) * width,
      );
    }
    position.needsUpdate = true;
    geo.computeVertexNormals();
    stream.position.copy(lip);
    const ring = (time * 1.6) % 1;
    ripple.position.set(lip.x + dx, height + 0.0006, lip.z);
    ripple.scale.setScalar((0.3 + 1.45 * ring) * rate);
    ripple.material.transparent = true;
    ripple.material.opacity = 0.8 * rate * (1 - ring);
  };
}

export function pouring(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const { root, animate, home, shadow } = stage(gltf, origin);
  const scale = 0.82;
  const tray = group(root, "Pouring tray", v(0, 0, -0.045));
  tray.scale.setScalar(scale);
  const { pivot, cup, puddle, stream, fill } = pouringTray(tray, wood);
  pivot.name = "Pitcher";
  cup.name = "Cup";
  puddle.visible = stream.visible = false;
  const base = pivot.position.clone();
  const onTray = shadow(0.206, 0.206, scale * 0.019);
  shadow(0.213, 0.207, scale * 0.019)(v(0.135 * scale, 0, tray.position.z));
  const flow = fallingWater(root);
  // Let the viewer pause at the lip, before water leaves the pitcher.
  return animate(6.7, 16.3, (t) => {
    const raised = hold(t, 1.71, 3.64, 13.47, 14.95);
    const across = hold(t, 3.13, 5.55, 12.1, 13.99);
    const volume =
      0.5 -
      0.5 * Math.cos(Math.PI * T.MathUtils.clamp((t - 6.86) / 4.21, 0, 1));
    const tilt = hold(t, 5.4, 6.86, 11.06, 12.79) * lipAngle(1 - volume);
    pivot.position.set(
      lerp(base.x, 0.117, across),
      spoutHeight(raised, tilt),
      0.019 * Math.sin(Math.PI * across),
    );
    pivot.rotation.z = -tilt;
    const grip = hold(t, 1.38, 1.68, 14.98, 15.28);
    const use = hold(t, 0.08, 1.4, 15.27, 16.3);
    const at = home.clone().lerp(handle(pivot, scale, tray.position), use);
    at.y += 0.073 * Math.sin(Math.PI * use);
    const lip = pivot.position.clone().multiplyScalar(scale).add(tray.position);
    const bottom = v(-0.107, -0.187, 0)
      .applyQuaternion(pivot.quaternion)
      .multiplyScalar(scale)
      .add(lip);
    onTray(bottom, bottom.y - scale * 0.019);
    fill(1 - volume, volume);
    flow(
      t,
      lip,
      scale * (0.032 + 0.123 * volume),
      hold(t, 6.86, 7.36, 10.36, 11.07),
    );
    const focus = at.clone().lerp(lip, hold(t, 1.2, 2.4, 12.88, 14.09));
    return {
      at,
      grip,
      span: 0.14,
      yaw: 0.29 - tilt * 0.27,
      focus,
      right: { roll: -0.4 * tilt, pitch: -0.19 * raised },
    };
  });
}

function relief(
  surface: Outline,
  depth: number,
  material: T.Material,
  parent: T.Group,
) {
  function outline(points: Point[]) {
    return points.map(([x, z]) => new T.Vector2(x * 0.095, -z * 0.095));
  }
  const shape = new T.Shape(outline(surface.outer));
  for (const ring of surface.holes ?? [])
    shape.holes.push(new T.Path(outline(ring)));
  return mesh(
    parent,
    new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).rotateX(
      -Math.PI / 2,
    ),
    material,
  );
}

export function landWater(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const { root, animate, home, shadow } = stage(gltf, origin);
  const rim = finish("#ae7649", wood),
    earth = finish("#d6a165", wood, 0.76);
  const blue = finish("#3088b3", null, 0.21);
  const forms = [0, 1].map((side) => {
    const tray = group(
      root,
      side ? "Lake" : "Island",
      v(side ? 0.158 : -0.064, 0, -0.043),
    );
    shadow(0.304, 0.306)(tray.position);
    block(tray, 0.206, 0.009, 0.206, rim, v(0, 0.0045, 0));
    for (const sign of [-1, 1]) {
      block(tray, 0.008, 0.035, 0.206, rim, v(sign * 0.099, 0.019, 0));
      block(tray, 0.19, 0.035, 0.008, rim, v(0, 0.019, sign * 0.099));
    }
    for (const outline of outlines(0, side))
      relief(outline, 0.021, earth, tray).position.y = 0.009;
    const water = relief(outlines(0, side, true)[0], 0.017, blue, tray);
    water.name = side ? "Water in lake" : "Water around island";
    water.position.y = 0.009;
    const [x, z] = waterPoint(0, side);
    return {
      water,
      lip: v(x * 0.095 - 0.014, 0.14, z * 0.095).add(tray.position),
    };
  });
  const pitcher = group(root, "Pitcher");
  const scale = 0.52;
  pitcher.scale.setScalar(scale);
  const jug = group(pitcher, "Ceramic", v(-0.107, -0.187, 0));
  vessel(jug, 0.078, 0.187, "#eff0dc", true);
  const water = waterSurface(jug);
  const flow = fallingWater(root);
  const start = v(-0.19, 0.187 * scale, -0.042);
  const cast = shadow(0.135, 0.129);
  return animate(9, 18, (t) => {
    const second = t >= 9;
    const s = second ? t - 9 : t;
    const use = hold(t, 0, 1.02, 16.96, 17.97);
    const across = hold(t, 1.48, 3.19, 14.76, 16.16);
    const a = ease(t, 3.85, 7.15),
      b = ease(t, 10.14, 13.61);
    const remaining = 1 - 0.35 * (a + b);
    const tilt =
      lipAngle(remaining) *
      hold(
        s,
        second ? 0.1 : 3.01,
        second ? 1.14 : 3.85,
        second ? 4.61 : 7.15,
        second ? 5.62 : 8.13,
      );
    const lip = pitcher.position.lerpVectors(
      forms[0].lip,
      forms[1].lip,
      ease(t, 8.05, 9.89),
    );
    lip.lerp(start, 1 - across);
    lip.y += 0.04 * hold(t, 1.23, 1.97, 15.7, 16.74);
    pitcher.rotation.z = -tilt;
    const base = v(-0.107, -0.187, 0)
      .applyQuaternion(pitcher.quaternion)
      .multiplyScalar(scale)
      .add(lip);
    cast(base, base.y);
    forms.forEach(({ water }, i) => {
      const level = i ? b : a;
      water.visible = level > 0.001;
      water.scale.z = 1;
      water.scale.y = level;
    });
    flow(
      t,
      lip,
      0.009 + 0.017 * (second ? b : a),
      0.63 *
        (second
          ? hold(s, 1.14, 1.59, 4.14, 4.61)
          : hold(s, 3.85, 4.34, 6.65, 7.15)),
    );
    water(remaining, tilt);
    const at = home
      .clone()
      .lerp(
        v(-0.232, -0.085, 0)
          .applyQuaternion(pitcher.quaternion)
          .multiplyScalar(scale)
          .add(lip),
        use,
      );
    at.y += 0.066 * Math.sin(use * Math.PI);
    return {
      at,
      focus: lip,
      grip: hold(t, 0.98, 1.22, 16.78, 17.03),
      yaw: -0.32 + 0.88 * ease(lip.x, -0.19, 0.14),
      right: { roll: -0.35 * tilt },
      sway: 0.13 * (1 - across),
    };
  });
}
