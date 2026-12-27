import { type State, type Part, parts, targets, view } from "./model";
import {
  type Point,
  bases,
  centres,
  cellEdge,
  cristae,
  golgiCurve,
  helix,
  roughCurve,
  tau,
  thread,
  vacuole,
  vesicles,
} from "./shapes";

export function drawCell(
  c: CanvasRenderingContext2D,
  state: State,
  cue?: Part,
) {
  c.save();
  c.setTransform(2, 0, 0, 2, 620, 480);
  c.clearRect(-310, -240, 620, 480);
  c.lineCap = c.lineJoin = "round";
  function curve(path: readonly Point[], color: string, thickness = 0) {
    c.beginPath();
    for (const [x, z] of path) c.lineTo(x, z);
    if (thickness) {
      c.lineWidth = thickness;
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
  }
  function oval(
    x: number,
    z: number,
    rx: number,
    rz: number,
    color: string,
    highlight?: string,
  ) {
    c.beginPath();
    c.ellipse(x, z, rx, rz, 0, 0, tau);
    if (highlight) {
      const g = c.createRadialGradient(
        x - 0.26 * rx,
        z - 0.25 * rz,
        0,
        x,
        z,
        rx,
      );
      g.addColorStop(0, highlight);
      g.addColorStop(1, color);
      c.fillStyle = g;
    } else c.fillStyle = color;
    c.fill();
  }
  function nucleus(radius: number) {
    c.save();
    c.scale(radius, radius);
    oval(0, 0, 1, 1, "#644383");
    oval(0, 0, 0.965, 0.965, parts.envelope.color);
    for (let i = 0; i < 18; i++)
      oval(
        0.93 * Math.cos((i * tau) / 18),
        0.93 * Math.sin((i * tau) / 18),
        0.029,
        0.029,
        "#e8c9f1",
      );
    oval(0, 0, 0.9, 0.9, "#59436d");
    oval(0, 0, 0.855, 0.855, "#c0a3d8", "#f4e3f5");
    for (let i = 0; i < 4; i++) {
      const path = thread(i);
      curve(path, parts.chromatin.color, 0.05);
      for (let j = 2; j < path.length; j += 7)
        oval(...path[j], 0.036, 0.036, "#c5759b");
    }
    oval(-0.14, 0.085, 0.257, 0.235, parts.nucleolus.color, "#ad80c7");
    c.restore();
  }
  function cell() {
    curve(cellEdge(0), "#5d7b38");
    curve(cellEdge(4), "#c6d780");
    curve(cellEdge(18), parts.wall.color);
    curve(cellEdge(23), parts.membrane.color);
    curve(cellEdge(33), "#f3e8bf");
    for (let i = 0; i < 66; i++)
      oval(232 * Math.cos(i * 13.8), 162 * Math.sin(i * 39.4), 2, 2, "#b6a36a");
    c.beginPath();
    for (let i = 0; i < vacuole.length; i++) {
      const [x, y] = vacuole[i],
        [u, v] = vacuole[(i + 1) % vacuole.length];
      if (!i) c.moveTo((x + u) / 2, (y + v) / 2);
      const [a, b] = vacuole[(i + 2) % vacuole.length];
      c.quadraticCurveTo(u, v, (u + a) / 2, (v + b) / 2);
    }
    const g = c.createRadialGradient(64, -24, 0, 60, -4, 115);
    g.addColorStop(0, "#dff6eb");
    g.addColorStop(1, parts.vacuole.color);
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = "#4c978a";
    c.lineWidth = 6;
    c.stroke();
    for (const [x, z, a] of centres.chloroplast) {
      c.save();
      c.translate(x, z);
      c.rotate(a);
      oval(0, 0, 51, 28, "#356c3d", "#84b446");
      oval(0, 0, 44, 21, "#a5cb67", "#c4df96");
      curve(
        [
          [-32, 0],
          [32, 0],
        ],
        "#3b824a",
        3,
      );
      for (let i = -1; i < 2; i++)
        for (let j = -1; j < 2; j++) oval(i * 23, j * 7, 8, 2.7, "#38773c");
      c.restore();
    }
    for (const [x, z, a] of centres.mitochondrion) {
      c.save();
      c.translate(x, z);
      c.rotate(a);
      oval(0, 0, 43, 23, parts.mitochondrion.color);
      oval(0, 0, 37, 17, "#f7b564", "#ffd09e");
      curve(cristae(), "#aa4932", 4.4);
      c.restore();
    }
    c.save();
    c.translate(-128, 9);
    nucleus(65);
    c.restore();
    for (let i = 0; i < 5; i++) {
      curve(golgiCurve(i), "#925928", 11);
      curve(golgiCurve(i), "#eab855", 8);
    }
    for (const [x, z] of vesicles)
      oval(x, z, 7, 7, parts.golgi.color, "#ffe5a9");
    for (let i = 0; i < 4; i++) {
      const path = roughCurve(i);
      curve(path, parts.er.color, 10);
      curve(path, "#8cb0d6", 5);
      for (let j = 1; j < path.length; j += 2)
        oval(...path[j], 3.7, 3.7, "#233971");
    }
  }
  function dna() {
    const segments: {
      height: number;
      points: Point[];
      color: string;
      thickness: number;
    }[] = [];
    for (const j of [0, 1]) {
      const strand = (t: number) => helix(t, angle, j);
      for (let i = 0; i < 110; i++) {
        const [x, z, y] = strand(i / 110),
          [u, v] = strand((i + 1) / 110);
        segments.push({
          height: y,
          points: [
            [x, z],
            [u, v],
          ],
          color: j ? "#a17cc8" : parts.strands.color,
          thickness: 22,
        });
      }
      for (let i = 0; i <= 22; i++) {
        const [x, z, y] = strand(i / 22),
          [u, v] = helix(i / 22, angle, 1 - j);
        segments.push({
          height: (y + 90) / 2,
          points: [
            [x, z],
            [(x + u) / 2, (z + v) / 2],
          ],
          color: bases[(i % 2) * 2 + ((j + Math.floor(i / 3)) % 2)],
          thickness: 11,
        });
      }
    }
    for (const item of segments.sort((a, b) => a.height - b.height)) {
      curve(item.points, item.color, item.thickness);
      if (item.thickness > 12)
        curve(
          item.points.map(([x, z]) => [x - 2, z - 3]),
          "#ffffff33",
          5,
        );
    }
  }
  const { angle, scale } = view(state);
  if (state.layer === "dna") dna();
  else {
    c.save();
    c.rotate(angle);
    c.scale(scale, scale);
    if (state.layer === "cell") cell();
    else nucleus(200);
    c.restore();
  }
  const selected = state.selected ?? cue;
  if (selected) {
    for (const { x, z } of targets(state, selected))
      for (const [thickness, color] of [
        [11, "#33423c"],
        [6, "#fff9e9"],
      ] as const) {
        c.beginPath();
        c.arc(x, z, 21, 0, tau);
        c.lineWidth = thickness;
        c.strokeStyle = color;
        c.stroke();
      }
  }
  c.restore();
}
