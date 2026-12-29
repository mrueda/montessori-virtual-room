import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { letters } from "../../../src/activities/movable-alphabet/model";
import { wordPrompts } from "../../../src/content/en/expansion";
import { pencils } from "../../../src/activities/metal-insets/model";
import { blue, red } from "../../../src/content/materialColors";
import { block, disk, finish, group, mesh, print, v } from "./objects";
import { carries, ease, hold, stage, type Direction } from "./motion";

// Three loose lowercase letters for the same sun invitation as the box.
// Extrude the curved outlines so the edges catch light as a letter lifts.
function woodenLetter(letter: string) {
  const shape = new T.Shape();
  if (letter === "s") {
    shape.moveTo(9, 8);
    shape.bezierCurveTo(3, 14, -10, 12, -9, 4);
    shape.bezierCurveTo(-9, -3, 6, 0, 5, -5);
    shape.bezierCurveTo(4, -9, -3, -9, -8, -4);
    shape.lineTo(-10, -8);
    shape.bezierCurveTo(-2, -15, 10, -12, 10, -5);
    shape.bezierCurveTo(10, 4, -5, 0, -4, 5);
    shape.bezierCurveTo(-4, 8, 2, 9, 7, 5);
  } else {
    shape.moveTo(-10, -11);
    shape.lineTo(-10, 11);
    shape.lineTo(-5, 11);
    shape.lineTo(-5, 8);
    shape.bezierCurveTo(0, 14, 10, 12, 10, 3);
    shape.lineTo(10, -11);
    shape.lineTo(5, -11);
    shape.lineTo(5, 2);
    shape.bezierCurveTo(5, 10, -5, 9, -5, 1);
    shape.lineTo(-5, -11);
  }
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 3.3,
    bevelSegments: 2,
    bevelThickness: 0.38,
    bevelSize: 0.38,
    curveSegments: 12,
  });
  if (letter === "u") geo.rotateZ(Math.PI);
  return geo
    .scale(0.0014, 0.0014, 0.0014)
    .rotateX(-Math.PI / 2)
    .translate(0, 0.00055, 0);
}

export function alphabet(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const { root, animate, home, shadow } = stage(gltf, origin);
  const oak = finish("#cb904b", wood);
  const step = 0.042,
    first = -0.252;
  block(
    root,
    0.552,
    0.012,
    0.116,
    finish("#f8dea7", wood),
    v(0, 0.006, -0.165),
  );
  for (let i = 0; i < 14; i++)
    block(
      root,
      0.003,
      0.012,
      0.116,
      oak,
      v(first + (i - 0.5) * step, 0.016, -0.165),
      0.00055,
    );
  for (let i = 0; i < 3; i++)
    block(root, 0.552, 0.012, 0.004, oak, v(0, 0.016, -0.22 + 0.055 * i));
  const card = group(root, "Picture of the sun", v(-0.174, 0, 0.021));
  block(card, 0.116, 0.002, 0.111, "#fbf8e9", v(0, 0.001, 0));
  print(card, 0.102, 0.102, v(0, 0.0022, 0), (c) => {
    c.fillStyle = "#f1ad25";
    c.beginPath();
    c.arc(192, 192, 87, 0, Math.PI * 2);
    c.fill();
    c.translate(192, 192);
    for (let i = 0; i < 14; i++) {
      c.rotate(Math.PI / 7);
      c.beginPath();
      c.moveTo(-13, 99);
      c.lineTo(0, 157 + (i % 2) * 9);
      c.lineTo(13, 99);
      c.fill();
    }
  });
  const word = wordPrompts[0].word;
  const actions = carries(home);
  for (const [i, letter] of letters.entries()) {
    const x = first + (i % 13) * step,
      z = i < 13 ? -0.193 : -0.137;
    const color = "aeiou".includes(letter) ? blue : red;
    print(root, 0.036, 0.042, v(x, 0.0122, z), (c) => {
      c.font = "600 363px Arial, sans-serif";
      c.fillStyle = color;
      c.textAlign = "center";
      c.fillText(letter, 192, 271);
    });
  }
  [...word].forEach((letter, i) => {
    const slot = letters.indexOf(letter);
    const color = letter === "u" ? blue : red;
    const piece = mesh(
      root,
      woodenLetter(letter),
      finish(color, null, 0.49),
      v(first + (slot % 13) * step, 0.0126, slot < 13 ? -0.193 : -0.137),
    );
    piece.name = "Letter " + letter;
    const onMat = shadow(0.062, 0.053);
    actions.add({
      object: piece,
      to: v(-0.052 + i * 0.06, 0.0005, 0.021),
      start: [1.35, 8.35, 12.53][i],
      seconds: [5.31, 4.14, 3.98][i],
      span: 0.23,
      offset: v(0, 0.01, 0),
      lift: 0.084,
      shadow: (p, y) => onMat(p, y + Math.max(0, p.y - 0.012)),
    });
  });
  return animate(8.15, 17.4, actions.sample);
}

function pencil(parent: T.Group, color: string, x: number, z: number) {
  const body = group(parent, "Pencil", v(x, 0.005, z));
  const up = v(0, 1, 0);
  mesh(
    body,
    new T.CylinderGeometry(0.004, 0.004, 0.146, 8),
    finish(color, null, 0.38),
    v(0, 0.088, 0),
  );
  mesh(
    body,
    new T.CylinderGeometry(0.004, 0.0006, 0.012, 16),
    "#dbad72",
    v(0, 0.009, 0),
  );
  mesh(
    body,
    new T.CylinderGeometry(0.0014, 0.00035, 0.003, 12),
    color,
    v(0, 0.0015, 0),
  );
  const ink = new T.TubeGeometry(
    new T.CatmullRomCurve3(
      Array.from({ length: 96 }, (_, i) => {
        const a = (2 * Math.PI * i) / 96;
        return v(Math.cos(a), 0, Math.sin(a));
      }),
      true,
    ),
    144,
    0.017,
    6,
    true,
  );
  const line = mesh(parent, ink, color);
  const tip = v(),
    direction = v();
  const rest = body.position.clone();
  function draw(t: number, radius: number, centre: T.Vector3) {
    const progress = ease(t, 2.1, 7.69);
    line.position.copy(centre);
    line.scale.setScalar(radius);
    line.geometry.setDrawRange(0, Math.floor(progress * 144) * 6 * 6);
    const use = hold(t, 1.01, 2.11, 7.72, 8.91);
    const angle = Math.PI * 2 * progress;
    tip.set(
      centre.x + Math.cos(angle) * radius,
      centre.y,
      centre.z + Math.sin(angle) * radius,
    );
    tip.lerp(rest, 1 - use);
    tip.y += 0.069 * Math.sin(Math.PI * use);
    body.position.copy(tip);
    const outward = Math.cos(angle) * 0.105;
    // At rest the pencil lies along the desk. In use the point leads
    // and the upper shaft angles away from the circular edge.
    direction
      .set(-0.51 * use + outward * use, 0.84 * use, 1 - 1.34 * use)
      .normalize();
    body.quaternion.setFromUnitVectors(up, direction);
    return tip.clone().addScaledVector(direction, 0.058);
  }
  return { draw, tip };
}

export function metalInsets(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const { root, animate, home, shadow } = stage(gltf, origin);
  const centre = v(0, 0.003, -0.052);
  const brass = finish("#cba45a", wood, 0.38);
  block(root, 0.199, 0.002, 0.199, "#fff9e9", v(0, 0.001, centre.z));
  const shape = new T.Shape();
  shape.moveTo(-0.084, -0.084);
  shape.lineTo(-0.084, 0.084);
  shape.lineTo(0.084, 0.084);
  shape.lineTo(0.084, -0.084);
  shape.closePath();
  const hole = new T.Path();
  hole.absarc(0, 0, 0.056, 0, Math.PI * 2, false);
  shape.holes.push(hole);
  const frame = mesh(
    root,
    new T.ExtrudeGeometry(shape, {
      depth: 0.0045,
      bevelEnabled: false,
      curveSegments: 64,
    }).rotateX(-Math.PI / 2),
    finish("#db6082", null, 0.4),
    centre.clone(),
  );
  frame.name = "Pink frame";
  const inset = group(root, "Blue inset", v(0.182, 0, centre.z));
  disk(inset, 0.055, 0.006, finish("#146baa", null, 0.36), v(0, 0.003, 0));
  disk(inset, 0.0045, 0.017, brass, v(0, 0.014, 0));
  mesh(inset, new T.SphereGeometry(0.0085, 20, 12), brass, v(0, 0.023, 0));
  const cast = shadow(0.169, 0.153, 0.002);
  const set = [
    pencil(root, pencils[0], -0.252, -0.139),
    pencil(root, pencils[1], -0.214, -0.139),
  ];
  const grip = v(),
    restFrame = v(0.204, 0, -0.218);
  const lift = v();
  return animate(14, 32, (t) => {
    const f = ease(t, 10.97, 12.72);
    frame.position.lerpVectors(centre, restFrame, f);
    frame.position.y += 0.109 * hold(t, 10.38, 11.56, 12.42, 13.07);
    const setDown = hold(t, 15.2, 16.98, 29.24, 30.77);
    inset.position.set(
      0.182 * (1 - setDown),
      0.002 * setDown +
        0.097 *
          (hold(t, 15, 15.81, 16.64, 17.32) +
            hold(t, 28.86, 29.6, 30.68, 31.29)),
      centre.z,
    );
    cast(inset.position, inset.position.y);
    const tracks = set.map((p, i) =>
      p.draw(t - (i ? 18.16 : 0), i ? 0.0572 : 0.0543, centre),
    );
    const which = t < 14 ? 0 : 1;
    const s = t - (which ? 18.16 : 0);
    const writing = hold(s, 0.12, 0.94, 8.97, 9.78);
    const target = home.clone().lerp(tracks[which], writing);
    const support = hold(t, 0.11, 1.06, 8.74, 9.6);
    const hand: Direction = {
      at: target,
      grip: hold(s, 0.86, 1.05, 8.86, 9.09),
      span: 0,
      yaw: 0.29 * writing,
      focus: target.clone().lerp(set[which].tip, writing),
      left: {
        at: v(0.078, 0.015, -0.119),
        use: support,
        yaw: -0.74,
        grip: 0.17,
        span: 0.19,
      },
    };
    if (t > 9.6 && t < 14) {
      const use = hold(t, 9.63, 10.24, 13.27, 13.94);
      grip.copy(frame.position).add(v(-0.077, 0.011, 0.045));
      target.lerp(grip, use);
      target.y += Math.sin(Math.PI * use) * 0.114;
      hand.grip = hold(t, 10.18, 10.38, 13.1, 13.31);
      hand.left = {
        at: lift.copy(frame.position).add(v(0.077, 0.011, 0.045)),
        use,
        grip: hand.grip,
        span: 0.13,
        yaw: -0.13,
      };
      hand.focus = frame.position;
    } else if ((t >= 14 && t < 18.16) || t > 28) {
      const use =
        hold(t, 14, 14.8, 17.47, 18.16) + hold(t, 28, 28.71, 31.46, 32);
      hand.grip =
        hold(t, 14.78, 14.98, 17.31, 17.52) +
        hold(t, 28.63, 28.86, 31.29, 31.51);
      grip.copy(inset.position).add(v(0, 0.023, 0));
      target.lerp(grip, use);
      target.y += Math.sin(Math.PI * use) * 0.118;
      hand.yaw = 0.68 * use;
      hand.focus = grip;
    }
    return hand;
  });
}
