import * as T from "three";
import { lesson } from "./lesson";
import { type Surface, type Point, ivory, ink } from "./surface";
import {
  type State,
  type Action,
  parts,
  layers,
  controls,
  point,
  targets,
  view,
  initialState,
  reduce,
  isComplete,
  checkWork,
  message,
  demoSteps,
} from "../../src/activities/cell-model/model";
import {
  centres,
  cellEdge,
  vacuole,
  vesicles,
  golgiCurve,
  roughCurve,
  thread,
  cristae,
  helix,
  tau,
  bases,
} from "../../src/activities/cell-model/shapes";

const cx = 330,
  cz = 288;
type V = [x: number, z: number, y: number];

function sculpture(p: Surface) {
  function oval(
    x: number,
    z: number,
    y: number,
    rx: number,
    rz: number,
    h: number,
    color: string,
  ) {
    const m = p.ball(x, z, 1, color, y - 1);
    m.scale.set(rx, h, rz);
    return m;
  }
  function line(
    key: string,
    points: V[],
    radius: number,
    color: string,
    closed = false,
  ) {
    const g = p.get("cell-tube-" + key, () => {
      const curve = new T.CatmullRomCurve3(
        points.map(([x, z, y]) => new T.Vector3(x, y, z)),
        closed,
      );
      return new T.TubeGeometry(
        curve,
        Math.max(14, points.length * 2),
        radius,
        7,
        closed,
      );
    });
    p.mesh(g, 0, 0, 0, color);
  }
  function sheet(
    key: string,
    points: Point[],
    height: number,
    radius: number,
    color: string,
  ) {
    line(
      key,
      points.map(([x, z]) => [x, z, height]),
      radius,
      color,
    );
    for (const [x, z] of [points[0], points.at(-1)!])
      oval(x, z, height, radius, radius, radius, color);
  }
  function nucleus(large: boolean) {
    const radius = large ? 200 : 65;
    const y = large ? 46 : 65;
    const at = (u: number) => u * radius;
    const shell = p.get(
      "cell-nucleus-" + radius,
      () =>
        new T.SphereGeometry(radius, 54, 18, 0, tau, Math.PI / 2, Math.PI / 2),
    );
    p.mesh(shell, 0, 0, y, "#6e508e").scale.y = (large ? 38 : 34) / radius;
    p.disk(0, 0, at(1), 5, "#5a427d", y);
    p.disk(0, 0, at(0.91), 6, "#d4b8db", y);
    for (const r of [0.87, 0.985]) {
      const rim = p.get(
        "cell-rim-" + radius + "-" + r,
        () => new T.TorusGeometry(at(r), at(0.026), 8, 72),
      );
      p.mesh(rim, 0, 0, y + 7, parts.nucleus.color).rotation.x = -Math.PI / 2;
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * tau;
      p.disk(
        at(0.929 * Math.cos(a)),
        at(0.929 * Math.sin(a)),
        at(0.025),
        3,
        "#dac7ee",
        y + 5,
      );
    }
    for (let i = 0; i < 4; i++) {
      const path = thread(i);
      line(
        "chromatin-" + large + "-" + i,
        path.map(([x, z], j) => [
          at(x),
          at(z),
          y + 11 + Math.sin(j * 0.24) * 2,
        ]),
        at(0.022),
        i % 2 ? "#925582" : parts.chromatin.color,
      );
      if (large)
        for (let j = 2; j < path.length; j += 7) {
          const [x, z] = path[j];
          oval(at(x), at(z), y + 11, 6, 6, 6, "#bf779e");
        }
    }
    oval(
      at(-0.14),
      at(0.085),
      y + 12,
      at(0.258),
      at(0.238),
      large ? 43 : 16,
      parts.nucleolus.color,
    );
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      oval(
        at(-0.14 + 0.145 * Math.cos(a)),
        at(0.085 + 0.12 * Math.sin(a)),
        y + (large ? 48 : 25),
        at(0.032),
        at(0.027),
        at(0.018),
        "#83549a",
      );
    }
  }
  function cell() {
    // Layered rim with the inside surface exposed, like a sliced relief model.
    p.shape(0, 0, cellEdge(0), 25, "#628547", 6);
    p.shape(0, 0, cellEdge(0), 26, parts.wall.color, 31, [cellEdge(23)]);
    p.shape(0, 0, cellEdge(4), 4, "#c6d780", 57, [cellEdge(20)]);
    p.shape(0, 0, cellEdge(23), 22, parts.membrane.color, 31, [cellEdge(33)]);
    p.shape(0, 0, cellEdge(33), 3, "#eedda9", 31);
    // Cytosol granules, deliberately kept lower than the sculpted organelles.
    for (let i = 0; i < 66; i++) {
      const x = 232 * Math.cos(i * 13.8),
        z = 162 * Math.sin(i * 39.4);
      oval(x, z, 34, 2, 2, 2, "#b8a769");
    }
    const contour = new T.CatmullRomCurve3(
      vacuole.map(([x, z]) => new T.Vector3(x, 0, z)),
      true,
    )
      .getPoints(99)
      .slice(0, -1)
      .map(({ x, z }): Point => [x, z]);
    p.shape(0, 0, contour, 10, parts.vacuole.color, 34);
    line(
      "tonoplast",
      contour.map(([x, z]) => [x, z, 44]),
      4,
      "#4f9d98",
      true,
    );
    line(
      "glint",
      [
        [24, -75, 45],
        [57, -74, 45],
        [108, -76, 45],
        [140, -76, 45],
        [152, -66, 45],
      ],
      1.8,
      "#ceefe1",
    );
    p.piece("nucleus", -128, 9, 0, () => nucleus(false));
    centres.chloroplast.forEach(([x, z, a], i) => {
      p.piece("chloroplast" + i, x, z, 0, () => {
        oval(0, 0, 45, 51, 28, 14, "#306f43");
        oval(0, 0, 51, 45, 23, 9, "#a4be52");
        for (let j = -1; j < 2; j++) {
          const v = j * 23;
          for (let k = 0; k < 4; k++)
            p.disk(
              v,
              j % 2 ? -1 : 3,
              8.5,
              2.4,
              k % 2 ? "#75aa36" : "#307533",
              57 + k * 2,
            ).scale.z = 0.64;
        }
      }).rotation.y = -a;
    });
    centres.mitochondrion.forEach(([x, z, a], i) => {
      p.piece("mitochondrion" + i, x, z, 0, () => {
        oval(0, 0, 43, 43, 23, 15, parts.mitochondrion.color);
        oval(0, 0, 51, 37, 17, 7, "#ffbe74");
        sheet("cristae", cristae(), 58, 2.6, "#a64531");
      }).rotation.y = -a;
    });
    for (let i = 0; i < 5; i++)
      sheet(
        "golgi-" + i,
        golgiCurve(i),
        43 + i * 2,
        5.1,
        i % 2 ? "#dd973c" : "#e6b24e",
      );
    for (const [x, z] of vesicles) oval(x, z, 41, 7, 7, 7, parts.golgi.color);
    for (let i = 0; i < 4; i++) {
      const points = roughCurve(i);
      const h = 57 - i * 4;
      sheet("er-" + i, points, h, 5.5, i % 2 ? "#7fa3c3" : parts.er.color);
      for (let j = 1; j < points.length; j += 2) {
        const [x, z] = points[j];
        oval(x, z, h + 5, 3.8, 3.8, 3.8, "#263d6e");
      }
    }
  }
  function dna() {
    for (let strand = 0; strand < 2; strand++) {
      const path = Array.from({ length: 90 }, (_, i) =>
        helix(i / 89, 0, strand),
      );
      for (const pt of path) pt[2] -= 90;
      line(
        "helix-" + strand,
        path,
        11,
        strand ? "#9172b3" : parts.strands.color,
      );
    }
    for (let i = 0; i <= 22; i++) {
      const a = helix(i / 22, 0, 0),
        b = helix(i / 22, 0, 1);
      a[2] -= 90;
      b[2] -= 90;
      const m: V = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0];
      for (const [j, end] of [a, b].entries()) {
        const delta = new T.Vector3(
          end[0] - m[0],
          end[2] - m[2],
          end[1] - m[1],
        );
        const center = new T.Vector3(m[0], m[2], m[1]).addScaledVector(
          delta,
          0.5,
        );
        const ring = p.disk(
          center.x,
          center.z,
          6,
          65,
          bases[(i % 2) * 2 + ((j + Math.floor(i / 3)) % 2)],
          center.y - 32.5,
        );
        ring.quaternion.setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          delta.normalize(),
        );
        oval(end[0], end[1], end[2], 12, 12, 12, j ? "#aa8ac6" : "#725fae");
      }
    }
  }
  return { cell, nucleus, dna };
}

function key(p: Surface, s: State, act: (a: Action) => void) {
  const section = layers[s.layer],
    dense = s.layer === "cell";
  const x = 821,
    start = dense ? 82 : 201,
    step = dense ? 61 : 87;
  p.box(x, 280, 345, 545, 9, ivory, 3);
  p.print(
    "cell-key",
    x,
    280,
    340,
    540,
    14,
    (c) => {
      c.fillStyle = ink;
      c.font = "600 35px Georgia";
      c.textAlign = "center";
      c.fillText(section.title, 170, dense ? 34 : 110, 319);
      section.parts.forEach((id, i) => {
        const part = parts[id],
          y = start - 10 + i * step;
        c.fillStyle = s.selected === id ? "#dce8d4" : "#f2eddb";
        c.beginPath();
        c.roundRect(5, y - 26, 330, 52, 10);
        c.fill();
        c.fillStyle = part.color;
        c.beginPath();
        c.arc(29, y, 13, 0, tau);
        c.fill();
        c.fillStyle = ink;
        c.textAlign = "left";
        c.textBaseline = "middle";
        c.font = "600 34px system-ui";
        c.fillText(part.name, 54, y, 239);
        if (s.seen.includes(id)) {
          c.strokeStyle = "#3d6947";
          c.lineWidth = 4;
          c.lineCap = "round";
          c.beginPath();
          c.moveTo(300, y);
          c.lineTo(308, y + 7);
          c.lineTo(321, y - 9);
          c.stroke();
        }
      });
      if (!dense) {
        c.textAlign = "center";
        c.font = "500 27px system-ui";
        c.fillStyle = "#615c4c";
        c.fillText("Enlarged model", 170, 465);
      }
    },
    true,
  );
  section.parts.forEach((id, i) => {
    const part = parts[id];
    const label = p.hit(
      part.name,
      x,
      start + i * step,
      333,
      dense ? 60 : 82,
      () => act(id),
      14,
    );
    // Let the printed key supply the selected background. The overlay must
    // stay transparent to leave its text readable.
    label.style.background = "transparent";
    label.setAttribute("aria-pressed", String(s.selected === id));
    label.setAttribute("aria-description", part.detail);
  });
}

function draw(p: Surface, s: State, act: (a: Action) => void) {
  const { cell, nucleus, dna } = sculpture(p);
  const { angle, scale } = view(s);
  p.message = message(s);
  p.box(500, 280, 1007, 568, 5, "#dbceae", -2);
  p.box(cx, 280, 620, 545, 3, "#fbf3dd", 3);
  if (s.layer === "dna") {
    const stand = p.piece("helix", cx, cz, 90, dna);
    stand.quaternion.setFromAxisAngle(
      new T.Vector3(0.927, 0, 0.375).normalize(),
      angle,
    );
  } else {
    const group = p.piece(
      s.layer === "cell" ? "leaf-cell" : "cutaway",
      cx,
      cz,
      6,
      () => {
        if (s.layer === "cell") cell();
        else nucleus(true);
      },
    );
    group.scale.setScalar(scale);
    group.rotation.y = -angle;
  }
  for (const id of layers[s.layer].parts) {
    for (const { x, z, w, d, y, label } of targets(s, id)) {
      const target = p.hit(label, cx + x, cz + z, w, d, () => act(id), y + 6);
      target.setAttribute("aria-description", parts[id].detail);
      if (s.selected === id) {
        const ring = p.get(
          "cell-selection",
          () => new T.TorusGeometry(21, 3.8, 8, 36),
        );
        p.mesh(ring, cx + x, cz + z, y + 12, ivory).rotation.x = Math.PI / 2;
        const outline = p.mesh(ring, cx + x, cz + z, y + 10, ink);
        outline.scale.setScalar(1.19);
        outline.rotation.x = Math.PI / 2;
      }
    }
  }
  key(p, s, act);
  for (const [a, label] of controls(s)) p.tool(label, () => act(a));
}

export const cellModel = lesson<State, Action>(
  { initialState, reduce, isComplete, checkWork },
  draw,
  demoSteps.map((a) => [a]),
);

export function cellCue(step: number): [number, number, number] {
  const index = Math.max(0, Math.min(step, demoSteps.length - 1));
  const action = demoSteps[index];
  // The guide points at the selected detail as the close-up opens.
  const state = demoSteps.slice(0, index).reduce<State>(reduce, initialState());
  const id = action === "zoom" ? state.selected! : action;
  const { x, z, y } = point(state, id);
  return [cx + x, cz + z, y + 7];
}
