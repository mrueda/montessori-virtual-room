import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { initialState as initialTransfer } from "../../../src/activities/transferring/model";
import { initialState as buttonState } from "../../../src/activities/dressing-frame/model";
import { dressingFrame } from "../../practical";
import { grain } from "../../textures";
import { block, finish, group, mesh, pottery, print, v } from "./objects";
import { carries, ease, hold, stage, type Direction } from "./motion";

const { lerp } = T.MathUtils;
const woodTone = "#ce9451",
  glaze = "#fbf4df";
export function transferring(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const { root, animate, home, shadow } = stage(gltf, origin);
  const tray = group(root, "Oak tray", v(0, 0, -0.072));
  const oak = finish(woodTone, wood);
  block(tray, 0.52, 0.012, 0.271, oak, v(0, 0.006, 0), 0.006);
  for (const sign of [-1, 1]) {
    block(tray, 0.514, 0.023, 0.008, oak, v(0, 0.022, sign * 0.132));
    block(tray, 0.009, 0.023, 0.271, oak, v(sign * 0.255, 0.022, 0));
    const bowl = pottery(
      tray,
      [
        [0, 0],
        [0.064, 0],
        [0.068, 0.003],
        [0.071, 0.01],
        [0.086, 0.019],
        [0.099, 0.037],
        [0.105, 0.052],
        [0.105, 0.057],
        [0.103, 0.059],
        [0.1, 0.058],
        [0.095, 0.044],
        [0.081, 0.026],
        [0.067, 0.016],
        [0, 0.016],
      ],
      glaze,
      v(sign * 0.127, 0.012, 0),
    );
    const rim = new T.TorusGeometry(0.103, 0.0015, 8, 64).rotateX(-Math.PI / 2);
    mesh(bowl, rim, "#427974", v(0, 0.057, 0));
    shadow(0.265, 0.26, 0.012)(v(sign * 0.127, 0, -0.072));
  }
  const transfer = carries(home);
  const balls = initialTransfer().bowls;
  const colors = [
    "#bc5b18",
    "#d87222",
    "#c66015",
    "#cf6c1a",
    "#c46b1a",
    "#bc5c14",
  ];
  // Take the nearest piece before reaching further into the bowl.
  for (const [index, i] of [5, 4, 0, 3, 1, 2].entries()) {
    const angle = (i * 2 * Math.PI) / balls.length + 0.12;
    const dx = Math.cos(angle) * 0.051,
      z = -0.072 + Math.sin(angle) * 0.051;
    const ball = mesh(
      root,
      new T.SphereGeometry(0.0225, 32, 20),
      finish(colors[i], wood, 0.51),
      v(-0.127 + dx, 0.051, z),
    );
    ball.name = "Ball " + (i + 1);
    const first = index === 0;
    transfer.add({
      object: ball,
      to: v(0.127 + dx, 0.051, z),
      span: 0.47,
      offset: v(0, 0.004, 0),
      start: first ? 0.12 : 8.25 + (index - 1) * 3.46,
      seconds: first ? 6.65 : 3.46,
      side: -0.015,
      lift: 0.105,
      shadow: shadow(0.083, 0.076, 0.029),
      move(s, hand) {
        hand.yaw = 0.12 + 0.39 * hold(s, 0.32, 0.74, 0.846, 1);
      },
    });
  }
  return animate(8.15, 26.8, transfer.sample);
}

export function setting(gltf: GLTF, origin: T.Vector3) {
  const { root, animate, home, shadow } = stage(gltf, origin);
  const actions = carries(home);
  const linen = finish("#efdebb", grain(true), 0.95);
  const cotton = finish("#347772", linen.map, 0.94);
  const level = 0.004;
  block(root, 0.37, level, 0.262, linen, v(-0.082, level / 2, -0.046));
  for (const side of [-1, 1]) {
    for (const x of [0.175, 0.178])
      block(
        root,
        0.0012,
        0.0006,
        0.244,
        cotton,
        v(-0.082 + side * x, level, -0.046),
        0,
      );
  }
  // The sewn outlines give the child a visual check on the finished setting.
  print(root, 0.37, 0.262, v(-0.082, level + 0.00018, -0.046), (ctx) => {
    ctx.scale(384 / 0.37, 384 / 0.262);
    ctx.translate(0.267, 0.177);
    ctx.strokeStyle = "#548076";
    ctx.lineWidth = 0.00165;
    ctx.lineCap = "round";
    ctx.setLineDash([0.0035, 0.0026]);
    for (const [x, z, r] of [
      [-0.091, -0.014, 0.087],
      [0.017, -0.128, 0.035],
    ]) {
      ctx.beginPath();
      ctx.arc(x, z, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeRect(-0.252, -0.075, 0.066, 0.096);
    ctx.beginPath();
    ctx.ellipse(0.031, -0.041, 0.019, 0.027, 0, Math.PI * 0.66, Math.PI * 2.34);
    ctx.lineTo(0.04, 0.08);
    ctx.lineTo(0.022, 0.08);
    ctx.closePath();
    ctx.stroke();
  });
  const dish = group(root, "Snack plate", v(0.162, 0, -0.119));
  pottery(
    dish,
    [
      [0, 0],
      [0.052, 0],
      [0.066, 0.006],
      [0.082, 0.015],
      [0.085, 0.017],
      [0.084, 0.02],
      [0.08, 0.021],
      [0.061, 0.011],
      [0.049, 0.008],
      [0, 0.008],
    ],
    glaze,
  );
  mesh(
    dish,
    new T.TorusGeometry(0.078, 0.0011, 8, 64).rotateX(-Math.PI / 2),
    "#20757a",
    v(0, 0.0205, 0),
  );
  const glass = group(root, "Water glass", v(0.275, 0, -0.076));
  const glassware = pottery(
    glass,
    [
      [0, 0],
      [0.024, 0],
      [0.028, 0.003],
      [0.033, 0.088],
      [0.031, 0.09],
      [0.029, 0.087],
      [0.025, 0.012],
      [0, 0.009],
    ],
    "#8dbebe",
  );
  glassware.material.transparent = true;
  glassware.material.opacity = 0.57;
  glassware.material.depthWrite = false;
  for (const y of [0.009, 0.088])
    mesh(
      glass,
      new T.TorusGeometry(y < 0.02 ? 0.026 : 0.0315, 0.0015, 8, 48).rotateX(
        -Math.PI / 2,
      ),
      "#d8f1ec",
      v(0, y, 0),
    );
  const spoon = group(root, "Spoon", v(0.105, 0, -0.247));
  spoon.rotation.y = -Math.PI / 2;
  const steel = new T.MeshStandardMaterial({
    color: "#c1c6bf",
    metalness: 0.27,
    roughness: 0.26,
  });
  block(
    spoon,
    0.014,
    0.004,
    0.108,
    steel,
    v(0, 0.008, 0.021),
    0.002,
  ).rotation.x = 0.093;
  const scoop = pottery(
    spoon,
    [
      [0, 0],
      [0.009, 0.002],
      [0.014, 0.006],
      [0.017, 0.011],
      [0.015, 0.011],
      [0.012, 0.006],
      [0, 0.001],
    ],
    "#c3c6c2",
    v(0, 0.0001, -0.045),
  );
  scoop.scale.z = 1.48;
  const napkin = group(root, "Napkin", v(-0.104, 0, -0.238));
  const flap = group(napkin, "Fold");
  for (const [pivot, side] of [
    [napkin, 1],
    [flap, -1],
  ] as const) {
    const cloth = group(pivot, "Linen", v(side * 0.031, 0.003, 0));
    block(cloth, 0.062, 0.005, 0.092, cotton);
    for (const z of [-0.037, 0.037])
      block(cloth, 0.0622, 0.0053, 0.002, linen, v(0, 0, z), 0);
  }
  actions.add({
    object: dish,
    start: 0.12,
    seconds: 4.1,
    to: v(-0.091, level, -0.014),
    offset: v(-0.079, 0.018, 0),
    support: v(0.079, 0.018, 0),
    yaw: 0.27,
    lift: 0.128,
    shadow: shadow(0.214, 0.21, level),
    lean: 0.07,
  });
  actions.add({
    object: glass,
    start: 4.36,
    seconds: 3.83,
    to: v(0.017, level, -0.128),
    span: 0.72,
    yaw: 0.62,
    offset: v(0, 0.064, 0),
    lift: 0.124,
    lean: 0.035,
    shadow: shadow(0.102, 0.097, level),
  });
  actions.add({
    object: spoon,
    start: 9.1,
    seconds: 3.6,
    to: v(0.031, level, 0.004),
    turn: 0,
    yaw: 0.93,
    offset: v(0, 0.011, 0.015),
    lift: 0.087,
    shadow: shadow(0.048, 0.19, level),
  });
  actions.add({
    object: napkin,
    start: 15.96,
    seconds: 3.66,
    to: v(-0.25, level, -0.027),
    span: 0.48,
    offset: v(0.03, 0.012, 0),
    lift: 0.084,
    shadow: shadow(0.111, 0.13, level),
  });
  const pick = v(),
    look = v();
  return animate(9, 20.8, (t) => {
    const hand = actions.sample(t);
    const fold = ease(t, 13.27, 14.95);
    flap.rotation.z = -Math.PI * fold;
    flap.position.y = 0.012 * fold;
    if (t >= 12.7 && t < 15.96) {
      const use = hold(t, 12.7, 13.24, 15, 15.96);
      pick
        .set(-0.055, 0.008, 0)
        .applyQuaternion(flap.quaternion)
        .add(flap.position)
        .add(napkin.position);
      pick.y += 0.011 * fold;
      hand.at.lerp(pick, use);
      hand.at.y += 0.04 * Math.sin(use * Math.PI);
      hand.grip = hold(t, 13.07, 13.28, 14.95, 15.12);
      hand.yaw = lerp(hand.yaw ?? 0, 0.12, use);
      hand.focus = look.copy(home).lerp(napkin.position, use);
      hand.left = {
        at: v(-0.05, 0.013, -0.243),
        use: hold(t, 12.71, 13.19, 13.65, 14.27),
        yaw: -0.9,
        span: 0,
        grip: 0.5,
      };
    }
    return hand;
  });
}

export function dressing(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const { root, animate, shadow, home } = stage(gltf, origin);
  const scale = 0.77,
    z = -0.065;
  const material = group(root, "Button frame", v(0, 0, z));
  const frame = dressingFrame(material, wood, grain(true));
  frame.update(buttonState(), false, 1);
  material.scale.setScalar(scale);
  shadow(0.57, 0.53)(material.position);
  const buttonZ = (i: number) => z + (i - 1.5) * 0.103 * scale;
  const contact = v(),
    steady = v();
  const open = (t: number) => hold(t, 10.48, 12.55, 14.6, 16.79);
  const buttonTime = 2.33;
  return animate(13.45, 28.32, (t) => {
    const closing = t > 13.45;
    const local = t - (closing ? 17.43 : 0.36);
    const index = T.MathUtils.clamp(Math.floor(local / buttonTime), 0, 3);
    for (let i = 0; i < 4; i++) {
      const s = local - i * buttonTime;
      const progress = ease(s, 0.69, 1.58);
      frame.buttonAt(i, closing ? 1 - progress : progress);
    }
    const spread = open(t);
    const angle = spread * 2.08;
    frame.panels[0].rotation.z = angle;
    frame.panels[1].rotation.z = -angle;
    const opening = t > 9.9 && t < 17.43;
    const s = local - index * buttonTime;
    const approach = opening
      ? hold(t, 9.9, 10.42, 16.91, 17.43)
      : hold(local, 0, 0.57, 3 * buttonTime + 1.68, 4 * buttonTime);
    // Keep both hands on the placket. Lift just clear of the last button,
    // slide along the seam, then bring the fingertips to the next hole.
    const advance = index < 3 ? ease(s, 1.76, buttonTime + 0.48) : 0;
    const settle = index > 0 ? ease(s, -0.57, 0.48) : 1;
    const grip = opening
      ? hold(t, 10.29, 10.48, 16.79, 16.96) *
        (1 - hold(t, 12.65, 13.16, 14, 14.55))
      : hold(s, 0.55, 0.72, 1.57, 1.76);
    const near = buttonZ(index + advance - (1 - settle));
    const button = frame.buttons[index];
    if (opening) {
      contact
        .set(0.183, 0.017, 0.017)
        .applyQuaternion(frame.panels[0].quaternion)
        .add(frame.panels[0].position)
        .multiplyScalar(scale)
        .add(material.position);
      steady
        .set(-0.183, 0.016, 0.017)
        .applyQuaternion(frame.panels[1].quaternion)
        .add(frame.panels[1].position)
        .multiplyScalar(scale)
        .add(material.position);
      const release = hold(t, 12.7, 13.34, 13.8, 14.53);
      contact.x -= release * 0.033;
      steady.x += release * 0.033;
      contact.y += release * 0.05;
      steady.y += release * 0.05;
    } else {
      const other =
        frame.buttons[index + (settle < 1 ? -1 : advance > 0 ? 1 : 0)];
      const l = settle < 1 ? 1 - settle : advance;
      const lift = Math.sin(Math.PI * l);
      contact.copy(button.position).lerp(other.position, l);
      contact.set(
        (contact.x - 0.24) * scale,
        0.043 + contact.y * scale + 0.042 * lift,
        near,
      );
      steady.set(0.035, 0.047 + 0.018 * lift, near - 0.012);
    }
    const hand: Direction = {
      at: home.clone().lerp(contact, approach),
      grip,
      span: 0.19 * approach,
      yaw: 0.53 * approach,
      focus: contact.clone().lerp(v(0, 0.044, z), 1 - approach),
      right: {
        roll: opening ? -0.25 * angle : -0.25 * button.rotation.z * approach,
      },
      left: {
        at: steady,
        use: approach,
        grip,
        span: 0.14,
        yaw: -0.6,
        roll: opening ? 0.25 * angle : 0,
      },
      lean: 0.08 * approach,
    };
    hand.at.y += Math.sin(Math.PI * approach) * 0.035;
    return hand;
  });
}
