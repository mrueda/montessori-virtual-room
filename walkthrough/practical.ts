import { waterSurface } from "./water";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { DressingState } from "../src/activities/dressing-frame/model";
import type { PourState } from "../src/activities/pouring/model";

function box(
  parent: T.Object3D,
  w: number,
  h: number,
  d: number,
  color: string,
  map: T.Texture | null = null,
  r = 0.004,
) {
  const obj = new T.Mesh(
    new RoundedBoxGeometry(w, h, d, 2, r),
    new T.MeshStandardMaterial({ color, map, roughness: 0.72 }),
  );
  obj.castShadow = obj.receiveShadow = true;
  parent.add(obj);
  return obj;
}
function round(parent: T.Object3D, r: number, h: number, color: string) {
  const obj = new T.Mesh(
    new T.CylinderGeometry(r, r, h, 40),
    new T.MeshStandardMaterial({ color, roughness: 0.36 }),
  );
  obj.castShadow = obj.receiveShadow = true;
  parent.add(obj);
  return obj;
}
function group(parent: T.Object3D) {
  const obj = new T.Group();
  parent.add(obj);
  return obj;
}

export function dressingFrame(
  root: T.Group,
  wood: T.Texture,
  cloth: T.Texture,
) {
  const frame = group(root);
  const panels = [-1, 1].map((side) => {
    box(frame, 0.038, 0.034, 0.51, "#c28a4f", wood, 0.009).position.set(
      side * 0.24,
      0.018,
      0,
    );
    box(frame, 0.52, 0.034, 0.038, "#e1ab6a", wood, 0.008).position.set(
      0,
      0.018,
      side * 0.238,
    );
    const panel = group(frame);
    panel.position.set(side * 0.24, side === 1 ? 0.043 : 0.034, 0);
    const fabric = side === 1 ? "#35777a" : "#509393";
    box(panel, 0.266, 0.01, 0.42, fabric, cloth).position.x = -side * 0.13;
    box(panel, 0.049, 0.004, 0.42, fabric, cloth).position.set(
      -side * 0.238,
      0.006,
      0,
    );
    for (const x of [0.216, 0.258]) {
      box(panel, 0.0016, 0.001, 0.414, "#b6d4c7").position.set(
        -side * x,
        0.0083,
        0,
      );
    }
    return panel;
  });
  const buttons = [0, 1, 2, 3].map((i) => {
    const z = (i - 1.5) * 0.103;
    const hole = box(panels[1], 0.008, 0.002, 0.048, "#163e40");
    hole.position.set(-0.24, 0.009, z);
    const disk = group(panels[0]);
    disk.position.set(0.24, 0.027, z);
    round(disk, 0.024, 0.009, "#e6ba73");
    round(disk, 0.019, 0.002, "#ffdf9f").position.y = 0.005;
    for (const x of [-0.005, 0.005])
      for (const dz of [-0.005, 0.005])
        round(disk, 0.002, 0.002, "#754521").position.set(x, 0.006, dz);
    for (const sign of [-1, 1]) {
      const thread = box(disk, 0.014, 0.0015, 0.002, "#347377");
      thread.position.y = 0.0075;
      thread.rotation.y = sign * 0.785;
    }
    return disk;
  });
  function buttonAt(i: number, phase: number) {
    const button = buttons[i];
    button.position.x = 0.24 - phase * 0.066;
    button.rotation.z = Math.sin(Math.PI * phase) * 1.13;
    button.position.y =
      0.027 - 0.012 * phase + 0.014 * Math.sin(Math.PI * phase);
  }
  function update(state: DressingState, onShelf: boolean, amount: number) {
    frame.scale.setScalar(onShelf ? 0.68 : 1);
    panels.forEach((panel, i) => {
      panel.rotation.z = T.MathUtils.lerp(
        panel.rotation.z,
        state.fabric === "joined" ? 0 : (i === 0 ? 1 : -1) * 2.12,
        amount,
      );
    });
    buttons.forEach((button, i) => {
      const x = state.closed[i] ? 0.24 : 0.174;
      buttonAt(
        i,
        (0.24 - T.MathUtils.lerp(button.position.x, x, amount)) / 0.066,
      );
    });
    return (
      panels.some(
        (p) =>
          Math.abs(
            Math.abs(p.rotation.z) - (state.fabric === "joined" ? 0 : 2.12),
          ) > 0.001,
      ) ||
      buttons.some(
        (b, i) =>
          Math.abs(b.position.x - (state.closed[i] ? 0.24 : 0.174)) > 0.0001,
      )
    );
  }
  return { buttons, panels, buttonAt, update };
}

export function vessel(
  parent: T.Group,
  r: number,
  h: number,
  color: string,
  spout: boolean,
) {
  const profile = [
    [0, 0],
    [r * 0.92, 0],
    [r, 0.009],
    [r, h - 0.005],
    [r - 0.003, h],
    [r - 0.007, h],
    [r - 0.008, h - 0.005],
    [r - 0.008, 0.012],
    [0, 0.012],
  ];
  const geometry = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    64,
  );
  const p = geometry.attributes.position;
  if (spout)
    for (let i = 0; i < p.count; i++) {
      const lip =
        Math.max(0, (p.getX(i) / r - 0.89) / 0.11) * Math.pow(p.getY(i) / h, 5);
      p.setX(i, p.getX(i) + 0.032 * lip);
    }
  geometry.computeVertexNormals();
  const body = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ color, roughness: 0.3, side: T.DoubleSide }),
  );
  body.castShadow = body.receiveShadow = true;
  parent.add(body);
  const handle = new T.Mesh(
    new T.TorusGeometry(h * 0.27, 0.011, 12, 32),
    body.material,
  );
  handle.position.set((spout ? -1 : 1) * r, h * 0.54, 0);
  handle.scale.x = 0.94;
  handle.castShadow = true;
  parent.add(handle);
}

// Lift the base of the 187 mm pitcher clear of the cup's 177 mm rim
// before crossing it. As the vessel tips, the handle rises and the lip
// can come closer to the cup. Both the demonstration and free work use it.
export function spoutHeight(lift: number, tilt: number) {
  return (
    0.207 + lift * (0.18 - 0.049 * T.MathUtils.smoothstep(tilt, 0.25, 0.85))
  );
}

export function pouringTray(root: T.Group, wood: T.Texture) {
  box(root, 0.63, 0.018, 0.35, "#d69d60", wood, 0.009).position.y = 0.01;
  for (const sign of [-1, 1]) {
    box(root, 0.63, 0.036, 0.012, "#ae7641", wood).position.set(
      0,
      0.028,
      sign * 0.169,
    );
    box(root, 0.014, 0.036, 0.33, "#bf8448", wood).position.set(
      sign * 0.308,
      0.028,
      0,
    );
  }
  const pivot = group(root),
    jug = group(pivot),
    cup = group(root);
  // The pitcher turns about its lip so the stream follows the spout.
  jug.position.set(-0.107, -0.187, 0);
  cup.position.set(0.135, 0.02, 0);
  vessel(jug, 0.078, 0.187, "#fff4d8", true);
  vessel(cup, 0.085, 0.157, "#66a199", false);
  const source = waterSurface(jug);
  const receiver = round(cup, 0.077, 0.001, "#50afc8");
  receiver.castShadow = false;
  const stream = round(root, 0.006, 1, "#69bfd5");
  const puddle = round(root, 0.085, 0.002, "#67b1c2");
  puddle.position.set(-0.027, 0.021, 0.063);
  pivot.position.set(-0.026, spoutHeight(0, 0), 0);
  let lift = 0,
    across = 0;
  function canPour(s: PourState) {
    return (
      s.held &&
      s.tilt > 25 &&
      s.source > 0 &&
      lift > 0.95 &&
      Math.abs(across - Number(s.overCup)) < 0.08 &&
      -pivot.rotation.z > T.MathUtils.degToRad(25)
    );
  }
  function update(s: PourState, amount: number) {
    const target = Number(s.held && s.overCup);
    const angle = -T.MathUtils.degToRad(s.tilt);
    lift = T.MathUtils.lerp(lift, Number(s.held), amount);
    across = T.MathUtils.lerp(across, target, amount);
    pivot.rotation.z = T.MathUtils.lerp(pivot.rotation.z, angle, amount);
    // Even a quick tap on Return follows the arc back around the rim.
    const clear = Math.max(lift, T.MathUtils.smoothstep(across, 0, 0.45));
    pivot.position.set(
      -0.026 + 0.161 * across,
      spoutHeight(clear, -pivot.rotation.z),
      0.063 * lift * (1 - across),
    );
    stream.visible = canPour(s);
    const level = 0.012 + s.receiver * 0.00123;
    const length = pivot.position.y - (s.overCup ? 0.02 + level : 0.022);
    stream.scale.set(s.tilt / 65, length, s.tilt / 65);
    stream.position.copy(pivot.position);
    stream.position.y -= length / 2;
    puddle.visible = s.spilled > 0;
    puddle.scale.set(
      Math.sqrt(s.spilled / 100),
      1,
      Math.sqrt(s.spilled / 100) * 0.7,
    );
    fill(s.source / 100, s.receiver / 100);
    return (
      Math.abs(lift - Number(s.held)) > 0.0001 ||
      Math.abs(across - target) > 0.0001 ||
      Math.abs(pivot.rotation.z - angle) > 0.001
    );
  }
  function fill(remaining: number, received: number) {
    source(remaining, -pivot.rotation.z);
    receiver.visible = received > 0;
    receiver.scale.y = received * 123;
    receiver.position.y = 0.012 + received * 0.0615;
  }
  return { jug, cup, puddle, pivot, receiver, stream, fill, update, canPour };
}
