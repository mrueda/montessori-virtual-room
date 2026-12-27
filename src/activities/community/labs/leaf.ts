import { structures } from "../../../content/en/biology";
import { focused, type Leaf, type Structure } from "./model";
import { leafSpots } from "./board";
import {
  ink,
  label,
  light,
  oval,
  path,
  round,
  stroke,
  type Context,
} from "./drawing";

function chloroplast(c: Context, x: number, y: number, angle: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  oval(c, 0, 2, 17, 10, "#234d3677");
  oval(c, 0, 0, 16, 10, light(c, -4, -4, 18, "#b8d949", "#2c742e"));
  for (let i = 0; i < 5; i++) {
    stroke(c, `M${-9 + i * 4} -3 l1 7`, "#246238ab", 2);
  }
  oval(c, -4, -6, 7, 2, "#f7ffabb9");
  c.restore();
}

function cell(c: Context, variant: number, close: boolean) {
  round(c, 0, 0, 353, 217, 27, "#466c39");
  round(c, 0, 0, 344, 208, 23, "#cada8e");
  round(c, 0, 0, 334, 198, 21, "#829d53");
  round(c, 0, 0, 331, 195, 20, light(c, 49, -18, 210, "#f9fac7", "#b0ce7d"));
  path(
    c,
    "M-116 -51 C-93 -71 104 -76 124 -42 Q151 13 105 53 C42 71 -65 70 -102 52 Q-98 17 -131 -3 Q-141 -31 -116 -51",
    light(c, -9, 10, 166, "#eefbe8", "#9ec9b2"),
    "#6a9672",
    3,
  );
  stroke(c, "M-101 -51 Q-3 -78 108 -48", "#ffffeaae", 4);
  for (let i = 0; i < 10; i++) {
    const x = -137 + i * 30;
    chloroplast(
      c,
      x + 3 * Math.sin(i),
      -83 + 5 * Math.sin(i * 3 + variant),
      Math.sin(i + variant),
    );
    if (i > 1)
      chloroplast(c, x + 6, 81 + 6 * Math.sin(i + variant), Math.sin(i * 5));
  }
  for (let i = 0; i < 4; i++) {
    chloroplast(c, 145, -52 + i * 33, 1.1 + i * 0.25);
    if (i < 2) chloroplast(c, -149, -52 + i * 31, 1.3);
  }
  oval(c, -126, 42, 38, 47, "#47335d5c");
  oval(c, -126, 41, 37, 44, light(c, -141, 24, 52, "#ecdbf7", "#7765a8"));
  oval(c, -122, 43, 15, 16, light(c, -127, 39, 19, "#a383c8", "#55437c"));
  if (close) {
    for (let i = 0; i < 43; i++) {
      const a = i * 2.39;
      oval(
        c,
        -126 + 28 * Math.cos(a),
        41 + 35 * Math.sin(a),
        1.6,
        1.3,
        "#66508c89",
      );
      oval(
        c,
        -133 + i * 6.4,
        64 + 8 * Math.sin(i * 5),
        1 + (i % 3),
        2,
        "#338b4e86",
      );
      oval(c, -129 + i * 6.2, -68 + 6 * Math.cos(i * 3), 2, 2, "#327d4380");
    }
  }
}

// Cached artwork is drawn at high resolution, then viewed through the eyepiece.
// Soft focus is a reduced-resolution sample of the same view at each setting.
const views = new WeakMap<
  Context["canvas"],
  { high: boolean; field: HTMLCanvasElement }
>();
function makeView(canvas: Context["canvas"], high: boolean) {
  const cached = views.get(canvas);
  if (cached?.high === high) return cached.field;
  const field = document.createElement("canvas");
  field.width = field.height = 960;
  const c = field.getContext("2d")!;
  c.translate(480, 480);
  const scale = high ? 2 : 0.5;
  c.scale(scale, scale);
  const n = high ? 1 : 5;
  for (let row = -n; row <= n; row++)
    for (let col = -Math.ceil(n * 0.6); col <= Math.ceil(n * 0.6); col++) {
      c.save();
      c.translate(350 * col + Math.sin(row * 4.3) * 134, 214 * row);
      if ((row + col) % 2) c.rotate(Math.PI);
      cell(c, row + col, high);
      c.restore();
    }
  views.set(canvas, { high, field });
  return field;
}

function fieldOfView(c: Context, s: Leaf) {
  const x = 290,
    y = 280;
  oval(c, x, y, 265, 265, "#48331c");
  oval(c, x, y, 261, 261, light(c, 105, 73, 505, "#efd29a", "#806643"));
  oval(c, x, y, 254, 254, "#1b3331");
  oval(c, x, y, 246, 246, "#566457");
  oval(c, x, y, 241, 241, "#102d2c");
  c.save();
  c.beginPath();
  c.arc(x, y, 235, 0, Math.PI * 2);
  c.clip();
  const field = makeView(c.canvas, s.high);
  if (s.high && s.focus) {
    const blurred = document.createElement("canvas");
    blurred.width = blurred.height = Math.abs(s.focus) === 2 ? 34 : 87;
    const b = blurred.getContext("2d")!;
    b.imageSmoothingQuality = "high";
    b.drawImage(field, 0, 0, blurred.width, blurred.height);
    c.drawImage(blurred, x - 240, y - 240, 480, 480);
  } else c.drawImage(field, x - 240, y - 240, 480, 480);
  const g = c.createRadialGradient(x, y, 161, x, y, 235);
  g.addColorStop(0, "#153f1900");
  g.addColorStop(0.85, "#02150825");
  g.addColorStop(1, "#122808a0");
  oval(c, x, y, 235, 235, g);
  c.restore();
  for (let i = 0; i < 64; i++) {
    c.save();
    c.translate(x, y);
    c.rotate((i * Math.PI) / 32);
    stroke(c, i % 4 ? "M0 -244 L0 -249" : "M0 -241 L0 -251", "#eee8d7b5", 2);
    c.restore();
  }
}
function optics(c: Context, s: Leaf) {
  round(c, 783, 76, 377, 88, 24, "#cfceb7");
  round(c, s.high ? 878 : 685, 76, 180, 88, 24, ink);
  label(c, "100×", 684, 76, 43, s.high ? ink : "#fffae5");
  label(c, "400×", 878, 76, 43, s.high ? "#fffae5" : ink);
  if (focused(s)) return;
  if (!s.high) {
    // Botanical drawing in the magnification selector.
    c.save();
    c.translate(781, 302);
    c.rotate(0.49);
    path(
      c,
      "M0 -141 Q-129 -11 0 94 Q129 -11 0 -141",
      light(c, -25, -68, 158, "#91af46", "#296044"),
      "#355935",
      3,
    );
    stroke(c, "M0 -118 Q-2 23 0 140", "#efe9ac", 4);
    for (let i = 0; i < 8; i++) {
      const y = -78 + i * 22,
        w = Math.sin(((i + 1) * Math.PI) / 10) * 52;
      stroke(c, `M0 ${y}l${w} -30 M0 ${y} l${-w} -30`, "#e2eda87d", 3);
    }
    c.restore();
    label(c, "Leaf tissue", 780, 490, 40);
    return;
  }
  label(c, "Focus", 783, 190, 43);
  for (let i = -2; i <= 2; i++) {
    const x = 781 + 65 * i;
    stroke(c, `M${x} 277v${i === 0 ? 44 : 27}`, i === 0 ? ink : "#899481", 5);
  }
  path(c, `M${781 + s.focus * 65} 268 l-15 -26 h30Z`, ink);
  for (const [x, text] of [
    [657, "−"],
    [906, "+"],
  ] as const) {
    oval(c, x, 449, 58, 58, "#583f25");
    oval(c, x, 443, 58, 58, light(c, x - 14, 406, 98, "#f3d9a8", "#ae8155"));
    label(c, text, x, 444, 62, ink);
  }
  oval(c, 781, 443, 53, 53, "#213a33");
  oval(c, 781, 443, 48, 48, light(c, 757, 404, 103, "#6b8a7a", "#20392e"));
  c.save();
  c.translate(781, 443);
  c.rotate(s.focus * 0.7);
  stroke(c, "M0 -18v-26", "#f9ead1", 6);
  c.restore();
}

export function drawLeaf(c: Context, s: Leaf) {
  fieldOfView(c, s);
  optics(c, s);
  if (!focused(s)) return;
  const tips = {
    wall: [225, 172],
    vacuole: [278, 303],
    nucleus: [159, 310],
    chloroplast: [394, 363],
  };
  for (const spot of leafSpots) {
    const { x, y, action } = spot;
    const isPin = action.startsWith("pin-");
    const part = (isPin ? action.slice(4) : action) as Structure;
    const { name, pin } = structures[part];
    const matched = s.matched.includes(part);
    const selected =
      s.inspecting === part || (isPin ? s.pin === part : s.name === part);
    const bg = selected ? "#e8be6c" : matched ? ink : "#fffbee";
    const fg = matched && !selected ? "#fffbee" : ink;
    if (isPin) {
      const [tx, ty] = tips[part];
      stroke(c, `M${x} ${y}L${tx} ${ty}`, "#fffbee", 9);
      stroke(c, `M${x} ${y}L${tx} ${ty}`, ink, 5);
      oval(c, tx, ty, 7, 7, ink);
      oval(c, x, y, 34, 34, ink);
      oval(c, x, y, 31, 31, bg);
      label(c, pin, x, y, 37, fg, 700);
    } else {
      round(c, x, y + 3, 365, 83, 16, "#9c8b68");
      round(c, x, y, 365, 83, 16, bg);
      label(
        c,
        matched ? pin + " · " + name : name,
        x,
        y,
        matched ? 31 : 35,
        fg,
      );
    }
  }
}
