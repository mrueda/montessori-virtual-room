import {
  ink,
  label,
  oval,
  path,
  round,
  stroke,
  type Context,
} from "../community/labs/drawing";
import type { StudioSpot } from "../studio/activity";
import {
  charts,
  example,
  initialState,
  records,
  reduce,
  type Action,
  type Chart,
  type State,
} from "./model";

type Spot = StudioSpot<Action>;
const paper = "#fffdf6",
  blue = "#146887",
  ochre = "#aa4c17",
  green = "#185846";
const bottom = 370;
const height = (value: number) => bottom - value * 7.5;
const tabs = charts.map((action, i) => ({
  action,
  x: 400 + i * 230,
  y: 51,
  w: 214,
  h: 82,
}));
const labels = {
  Bars: "Bar chart",
  Line: "Line chart",
  Scatter: "Scatter plot",
};
const descriptions = {
  Bars: "Daily water use in litres.",
  Line: "Daily air temperature in degrees Celsius.",
  Scatter:
    "Air temperature on the horizontal axis and water use on the vertical axis.",
};
// Water and temperature both use a fixed zero-to-thirty scale. Only the
// scatter plot spaces observations by temperature instead of calendar order.
function points(s: State) {
  return records(s).map((row, i) => {
    const column = s.chart === "Scatter" ? (row.temperature - 18) / 2 : i;
    const value = s.chart === "Line" ? row.temperature : row.water;
    return {
      ...row,
      value,
      x: 158 + 148 * column,
      y: height(value),
      selected: s.selected === row.day,
    };
  });
}
function controls(s: State): Spot[] {
  const box = { y: 491, h: 106 };
  if (s.selected !== "Thursday")
    return [
      {
        ...box,
        x: 785,
        w: 372,
        action: "edit",
        label: "Edit Thursday",
        description: "Select Thursday to change the water entry.",
      },
    ];
  const edit = {
    ...box,
    w: 176,
    description: `Thursday currently reads ${s.thursday} litres.`,
  };
  return [
    {
      ...edit,
      x: 687,
      action: "less",
      label: "Remove 4 litres",
      disabled: s.thursday === 4,
    },
    {
      ...edit,
      x: 883,
      action: "more",
      label: "Add 4 litres",
      disabled: s.thursday === 28,
    },
  ];
}
export function targets(s: State): Spot[] {
  return [
    ...tabs.map((tab) => ({
      ...tab,
      label: labels[tab.action],
      description: descriptions[tab.action],
      pressed: tab.action === s.chart,
    })),
    ...points(s).map((row) => ({
      action: row.day,
      label: row.day,
      pressed: row.selected,
      description: `${row.temperature} degrees Celsius, ${row.water} litres.`,
      x: row.x,
      y: 267,
      w: 140,
      h: 322,
    })),
    ...controls(s),
  ];
}
export function demoSpot(index: number) {
  const step = Math.max(0, Math.min(example.length - 1, index));
  const s = example.slice(0, step).reduce(reduce, initialState());
  const spot = targets(s).find((target) => target.action === example[step])!;
  const point = points(s).find((row) => row.day === spot.action);
  return point ? { ...spot, y: point.y } : spot;
}

function icon(c: Context, chart: Chart, x: number, y: number, color: string) {
  c.save();
  c.translate(x, y);
  if (chart === "Bars") {
    [19, 38, 28].forEach((h, i) =>
      round(c, i * 15 - 15, 19 - h / 2, 10, h, 3, color),
    );
  } else if (chart === "Line") {
    stroke(c, "M-20 13L-7 -4L5 3L20 -16", color, 5);
  } else {
    for (const [px, py] of [
      [-18, 12],
      [-12, -5],
      [2, 5],
      [11, -15],
      [19, -3],
    ])
      oval(c, px, py, 5, 5, color);
  }
  c.restore();
}
function weather(c: Context, x: number, y: number, air: boolean) {
  c.save();
  c.translate(x, y);
  if (air) {
    oval(c, 0, 0, 12, 12, ochre);
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      stroke(c, "M0 -19V-24", ochre, 4);
    }
  } else {
    path(c, "M0 -25Q-17 -2 -17 6A17 17 0 1 0 17 6Q17 -2 0 -25", blue);
    stroke(c, "M-10 5Q-10 12 -5 14", paper, 3);
  }
  c.restore();
}
function header(c: Context, chart: Chart) {
  const air = chart === "Line";
  weather(c, 51, 51, air);
  label(
    c,
    air ? "Air (°C)" : "Water (L)",
    171,
    51,
    36,
    air ? ochre : blue,
    700,
  );
  for (const tab of tabs) {
    const active = tab.action === chart,
      color = active ? paper : ink;
    round(c, tab.x, tab.y, tab.w, tab.h, 19, active ? green : "#eaf0e8");
    icon(c, tab.action, tab.x - 66, tab.y, color);
    label(c, tab.action, tab.x + 25, tab.y, 34, color, 650);
  }
}
function plot(c: Context, s: State) {
  const rows = points(s);
  const picked = rows.find((row) => row.selected)!;
  const scatter = s.chart === "Scatter",
    line = s.chart === "Line";
  round(c, picked.x, 265, 131, 316, 15, "#f7edd1");
  for (let n = 0; n <= 30; n += 5) {
    const y = height(n);
    stroke(c, `M83 ${y}H971`, n % 10 ? "#e9ede5" : "#ccd9d1", 2);
    if (n % 10 === 0) label(c, String(n), 47, y, 35);
  }
  stroke(c, `M83 ${height(30)}V370H971`, "#668176", 3);
  if (line) {
    const d = "M" + rows.map(({ x, y }) => x + " " + y).join("L");
    const wash = c.createLinearGradient(0, 142, 0, bottom);
    wash.addColorStop(0, "#e397565d");
    wash.addColorStop(1, "#e3975606");
    path(c, d + "V370H158Z", wash);
    stroke(c, d, ochre, 6);
  }
  if (scatter) {
    c.setLineDash([6, 9]);
    stroke(c, `M83 ${picked.y}H${picked.x}V370`, "#6b8f91", 3);
    c.setLineDash([]);
  }
  for (const { x, y, value, selected, day, temperature } of rows) {
    const color = line ? ochre : blue;
    const short = day.slice(0, 3);
    if (s.chart === "Bars") {
      c.fillStyle = selected ? blue : "#5595a7";
      c.beginPath();
      c.roundRect(x - 39, y, 78, bottom - y, [11, 11, 0, 0]);
      c.fill();
    } else {
      oval(
        c,
        x,
        y,
        selected ? 20 : 14,
        selected ? 20 : 14,
        selected ? ink : color,
      );
      oval(c, x, y, selected ? 13 : 8, selected ? 13 : 8, paper);
      if (selected) oval(c, x, y, 8, 8, color);
    }
    const ly = y - (s.chart === "Bars" ? 24 : 38);
    round(c, x, ly, scatter ? 94 : 60, 39, 8, selected ? "#f7edd1" : paper);
    label(
      c,
      scatter ? short : String(value),
      x,
      ly,
      36,
      color,
      selected ? 800 : 600,
    );
    label(
      c,
      scatter ? temperature + "°C" : short,
      x,
      400,
      36,
      ink,
      selected ? 800 : 500,
    );
  }
  round(c, picked.x, 424, 62, 5, 3, green);
  return picked;
}
export function paint(c: Context, s: State) {
  c.save();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineCap = c.lineJoin = "round";
  round(c, 500, 280, 1000, 560, 0, paper);
  header(c, s.chart);
  const picked = plot(c, s);
  round(c, 500, 494, 1000, 132, 0, "#ebf2ed");
  label(c, picked.day, 143, 491, 37, ink, 700);
  weather(c, 311, 491, true);
  label(c, picked.temperature + "°C", 389, 491, 35, ochre);
  weather(c, 475, 491, false);
  label(c, picked.water + " L", 537, 491, 35, blue, 700);
  for (const button of controls(s)) {
    const text =
      button.action === "edit"
        ? button.label
        : button.action === "more"
          ? "+4 L"
          : "−4 L";
    round(
      c,
      button.x,
      button.y,
      button.w,
      button.h - 11,
      19,
      button.disabled ? "#becac0" : green,
    );
    label(c, text, button.x, button.y, 38, button.disabled ? ink : paper, 650);
  }
  c.restore();
}
