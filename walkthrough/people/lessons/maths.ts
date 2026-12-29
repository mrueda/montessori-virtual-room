import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { expectedSlots } from "../../../src/activities/cards-counters/model";
import * as stamps from "../../../src/activities/stamp-game/model";
import * as board from "../../../src/activities/checkerboard/model";
import { pairs } from "../../../src/activities/constructive-triangles/model";
import {
  red,
  placeColors,
  beadColors,
} from "../../../src/content/materialColors";
import { block, disk, finish, group, label, mesh, v } from "./objects";
import { carries, ease, hold, stage } from "./motion";

export function counters(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const { root, animate, home, shadow } = stage(gltf, origin);
  const actions = carries(home);
  const oak = finish("#ffdfa1", wood);
  const lacquer = finish(red, wood, 0.44);
  const x = (value: number) => (value - 5.5) * 0.064;
  const z = (slot: number) => -0.108 + Math.floor(slot / 3) * 0.039;
  const column = (n: number, slot: number) => x(n) + ((slot % 3) - 1) * 0.015;
  let loose = 0;
  for (let n = 1; n <= 10; n++) {
    const card = group(root, "Numeral " + n, v(x(n), 0, -0.175));
    block(card, 0.056, 0.005, 0.059, oak, v(0, 0.0025, 0));
    label(card, n, 0.044, v(0, 0.0054, 0), "#aa251b");
    for (const slot of expectedSlots(n)) {
      const target = v(column(n, slot), 0.004, z(slot));
      // Leave five and six empty. The other eight columns are already
      // complete, so the two examples account for all 55 counters.
      const moving = n === 5 || n === 6;
      const from = moving
        ? v(
            -0.125 + (loose % 6) * 0.03,
            0.004,
            0.081 + Math.floor(loose / 6) * 0.03,
          )
        : target;
      const counter = disk(root, 0.012, 0.007, lacquer, from);
      counter.name = "Counter " + n + "." + slot;
      if (moving) {
        const i = loose++;
        actions.add({
          object: counter,
          to: target,
          start: i < 5 ? 0.12 + 2.35 * i : 13 + 2.28 * (i - 5),
          seconds: i < 5 ? 2.3 : 2.24,
          offset: v(0, 0.007, 0),
          span: 0.15,
          lift: 0.054,
          lean: 0.157,
          shadow: shadow(0.047, 0.041),
        });
      }
    }
  }
  return animate(12.88, 29, (t) => {
    const hand = actions.sample(t);
    const point = hold(t, 26.86, 27.34, 28.44, 28.98);
    if (point) {
      const look = v(
        x(6),
        0.012,
        T.MathUtils.lerp(0.022, -0.128, ease(t, 27.34, 28.46)),
      );
      hand.at.lerp(look, point);
      hand.focus = look;
      hand.right = { point };
    }
    return hand;
  });
}

export function stampGame(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const { root, animate, home, shadow } = stage(gltf, origin);
  const move = carries(home);
  const [a, b] = stamps.problems[0];
  const colors = placeColors.map((col) => finish(col, wood, 0.59));
  const top = -0.194,
    margin = 0.034;
  const mat = finish("#dce3cb", null, 0.93);
  block(root, 0.536, 0.003, 0.383, mat, v(0, 0.0015, -0.05));
  const divider = block(
    root,
    0.38,
    0.008,
    0.009,
    finish("#704333", wood),
    v(0, 0.008, -0.038),
  );
  divider.name = "Divider";
  move.add({
    object: divider,
    to: v(0, 0.007, -0.254),
    start: 0.06,
    seconds: 2.82,
    offset: v(-0.107, 0.008, 0),
    support: v(0.107, 0.008, 0),
    lift: 0.078,
  });
  const column = (c: number) => 0.167 - (3 - c) * 0.094;
  // In this static addition each column fits on one line. Keep the
  // individual stamps touching while the hand slides a group upwards.
  for (const [row, number] of [a, b].entries()) {
    const start = row ? 0.003 : top;
    label(root, number, 0.026, v(-0.206, 0.0034, start + 0.03));
    for (let c = 3; c >= 0; c--) {
      const n = board.digit(number, 3 - c),
        x = column(c);
      const pile = group(
        root,
        "Stamps " + row + "." + stamps.values[c],
        v(x, 0.003, start),
      );
      for (let j = 0; j < n; j++) {
        const stamp = group(
          pile,
          String(stamps.values[c]),
          v(0, 0, j * margin),
        );
        block(
          stamp,
          0.033,
          0.006,
          0.0335,
          colors[(3 - c) % 3],
          v(0, 0.003, 0),
          0.001,
        );
        label(
          stamp,
          stamps.values[c],
          c === 0 ? 0.011 : 0.016,
          v(0, 0.0063, 0),
          "#fffbed",
        );
      }
      if (!row) continue;
      move.add({
        object: pile,
        to: v(x, 0.003, top + board.digit(a, 3 - c) * margin),
        start: [15.58, 11.38, 6.59, 2.95][c],
        seconds: 3.58,
        offset: v(0, 0.016, (n - 1) * margin + 0.01),
        span: 0.02,
        lift: 0,
        side: 0,
        shadow: shadow(0.057, 0.052, 0.003),
        move(s, hand) {
          hand.right = { point: hold(s, 0, 0.17, 0.85, 1) };
          hand.yaw = 0.05;
        },
      });
    }
  }
  const total = String(a + b);
  const result = group(root, "Recorded sum", v(0, 0.003, 0.104));
  for (let i = 0; i < 4; i++)
    label(result, total[i], 0.035, v(column(i), 0.0004, 0));
  return animate(11.25, 22.5, (t) => {
    const hand = move.sample(t);
    result.visible = t >= 20.04;
    return hand;
  });
}

export function checkerboard(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const { root, animate, home, shadow } = stage(gltf, origin);
  const actions = carries(home);
  const [a, b] = board.problems[0];
  const step = 0.056,
    x = (i: number) => 0.178 - (i % 9) * step,
    z = (i: number) => 0.004 - Math.floor(i / 9) * step;
  const colors = placeColors.map((color) => finish(color, wood));
  const oak = finish("#d7a162", wood);
  block(root, 0.582, 0.012, 0.298, oak, v(-0.02, 0.006, -0.057), 0.004);
  for (let j = 0; j < 36; j++) {
    const square = block(
      root,
      step - 0.0007,
      0.004,
      step - 0.0007,
      colors[board.power(j) % 3],
      v(x(j), 0.014, z(j)),
      0.0005,
    );
    square.name = "Square " + (j + 1);
    if (j < 9 && board.digit(a, j)) {
      block(root, 0.043, 0.005, 0.041, "#fff4cf", v(x(j), 0.0145, 0.06));
      label(root, board.digit(a, j), 0.036, v(x(j), 0.0175, 0.06));
    }
    if (j % 9 === 0 && board.digit(b, j / 9)) {
      block(root, 0.04, 0.005, 0.04, "#da4235", v(0.235, 0.0145, z(j)));
      label(
        root,
        board.digit(b, j / 9),
        0.034,
        v(0.235, 0.0175, z(j)),
        "#fffaf3",
      );
    }
  }
  const wire = finish("#c9a76e", null, 0.29);
  const beads = new T.SphereGeometry(0.0066, 20, 14);
  const tints = beadColors.map((color) => finish(color, null, 0.31));
  const groups: T.Group[] = [];
  for (const [i, square] of [0, 0, 1, 1, 9, 10].entries()) {
    const length = board.digit(a, square % 9);
    const bar = group(
      root,
      "Bead bar " + (i + 1),
      v(-0.145 + 0.042 * i, 0.007, 0.119),
    );
    const stem = disk(bar, 0.001, 0.014 * length + 0.004, wire);
    stem.rotation.x = Math.PI / 2;
    for (let j = 0; j < length; j++)
      mesh(
        bar,
        beads,
        tints[length - 1],
        v(0, 0, 0.014 * (j - (length - 1) * 0.5)),
      );
    groups.push(bar);
    const targetX = x(square) + [-0.009, 0.009, -0.017, 0, 0, 0][i];
    actions.add({
      object: bar,
      to: v(targetX, 0.023, z(square)),
      start: 0.16 + 3.06 * i + (i >= 4 ? 1.27 : 0),
      seconds: 3.03,
      lift: 0.053,
      offset: v(0, 0.004, 0),
      span: length === 3 ? 0.36 : 0.19,
      lean: 0.212,
      shadow: shadow(0.043, 0.064, 0.016),
    });
  }
  // Slide one three-bar into tens and one two-bar into hundreds.
  for (let i = 0; i < 2; i++) {
    actions.add({
      object: groups[4 + i],
      to: v(x(i + 1) + (i === 0 ? 0.017 : 0), 0.023, z(0)),
      start: 19.97 + i * 3.13,
      seconds: 3.05,
      offset: v(0, 0.004, 0),
      lift: 0.018,
      side: 0,
      span: i === 0 ? 0.36 : 0.19,
    });
  }
  return animate(13.13, 27.3, actions.sample);
}

export function triangles(gltf: GLTF, origin: T.Vector3, wood: T.Texture) {
  const { root, animate, home, shadow } = stage(gltf, origin);
  const move = carries(home);
  const scale = 0.00092;
  const ink = finish("#292422");
  for (let n = 0; n < 2; n++) {
    const pair = pairs[n],
      surface = finish(pair.color, wood, 0.56);
    const [a, b] = pair.edge.map((i) => pair.points[i]);
    const edgeX = ((a[0] + b[0]) / 2) * scale,
      edgeZ = ((a[1] + b[1]) / 2) * scale;
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]) * scale;
    const tilt = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    const start = v(-0.182, 0.0005, n ? 0.045 : -0.154);
    const shape = new T.Shape(
      pair.points.map(([x, z]) => new T.Vector2(x * scale, -z * scale)),
    );
    const geo = new T.ExtrudeGeometry(shape, {
      depth: 0.009,
      bevelThickness: 0.0004,
      bevelSize: 0.0003,
      bevelSegments: 2,
    }).rotateX(-Math.PI / 2);
    for (let i = 0; i < 2; i++) {
      const part = group(
        root,
        pair.name + (i ? " B" : " A"),
        i ? v(0.142, 0.0005, n ? 0.064 : -0.13) : start,
      );
      mesh(part, geo, surface);
      block(
        part,
        length - 0.004,
        0.0006,
        0.0042,
        ink,
        v(edgeX - 0.0015, 0.00955, edgeZ - 0.0016),
        0.00025,
      ).rotation.y = tilt;
      if (!i) continue;
      part.rotation.y = Math.PI - 0.93;
      const target = start
        .clone()
        .add(
          v(
            pair.offset[0] * scale + 0.00045,
            0,
            pair.offset[1] * scale + 0.00045,
          ),
        );
      move.add({
        object: part,
        to: target,
        start: 0.21 + n * 9.15,
        seconds: 8.3,
        turn: Math.PI,
        yaw: -2.95,
        offset: v(0, 0.016, 0),
        side: 0,
        lift: 0.0009,
        shadow: shadow(0.148, 0.112),
        move(s, hand) {
          hand.grip = 0.22;
          hand.right = { point: hold(s, 0, 0.17, 0.85, 1) };
        },
      });
    }
  }
  return animate(9.12, 18.9, move.sample);
}
