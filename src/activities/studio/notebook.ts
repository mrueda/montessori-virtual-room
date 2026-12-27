import { observations, samples } from "../soil-study/model";
import {
  ink,
  label,
  light,
  oval,
  path,
  round,
  stroke,
  type Context,
} from "../community/labs/drawing";
import { fields, firstDifference, percentages, type Notebook } from "./model";
import { fieldY, keyX } from "./board";

const pencil = "#315b74",
  paper = "#fff8e6",
  line = "#d4c8a9";

function specimen(c: Context, bed: number) {
  c.save();
  c.translate(57, 55);
  c.rotate(-0.43);
  if (bed === 0) {
    stroke(c, "M0 -7 Q-9 -24 -2 -32", "#874b28", 5);
    path(c, "M-2 -18 Q10 -38 28 -21 Q17 -6 -2 -18", "#4b753f");
    path(
      c,
      "M1 -10 C-19 -22 -37 1 -21 19 Q-11 34 1 27 Q20 35 26 10 Q28 -19 1 -10",
      light(c, -10, -6, 37, "#f07847", "#ab392c"),
    );
    stroke(c, "M-16 -2 Q-19 1 -17 7", "#ffd9a8", 4);
  } else {
    for (let i = 0; i < 5; i++) {
      c.rotate(0.38);
      oval(c, -10, -14, 4, 14, i % 2 ? "#7d9d4c" : "#3f733b", -0.5);
    }
    c.rotate(-1.9);
    path(
      c,
      "M-13 -6 Q0 -15 13 -6 Q9 19 -3 36 Q-15 17 -13 -6",
      light(c, -8, -4, 30, "#ffbe56", "#d66b29"),
    );
    stroke(c, "M-9 4h9 M0 14h6", "#a24b1e", 2.5);
  }
  c.restore();
}

function column(c: Context, bed: number) {
  const x = 79;
  const bottom = 365;
  round(c, x, 230, 108, 297, 23, "#89a59d");
  round(c, x, 230, 100, 290, 21, "#e1ece0");
  round(c, x, 230, 93, 278, 17, "#607463");
  c.save();
  c.clip();
  let y = bottom;
  samples[bed].layers.forEach((thickness, i) => {
    const height = thickness * 5.2;
    c.fillStyle = observations[i].color;
    c.fillRect(x - 48, y - height, 96, height);
    for (let k = 0; k < 110; k++) {
      const px = x - 45 + ((k * 61) % 91),
        py = y - (((k * 79) % 137) * height) / 137;
      oval(
        c,
        px,
        py,
        (3 - i) * 0.8,
        2 - i * 0.6,
        k % 2 ? "#fff1c347" : "#62331445",
        k,
      );
    }
    y -= height;
    stroke(c, `M${x - 46} ${y}h92`, "#6940236e", 2);
  });
  c.fillStyle = "#ffffff48";
  c.fillRect(40, 100, 8, 265);
  for (let i = 0; i <= 10; i++)
    stroke(c, `M125 ${bottom - 26 * i}h${i % 2 ? -11 : -22}`, "#322c28", 2.6);
  c.restore();
  round(c, x, 87, 112, 21, 6, "#536761");
  stroke(c, "M31 82h95", "#899585", 4);
  label(c, "50 mm", x, 404, 28, ink);
}
export function drawNotebook(c: Context, s: Notebook) {
  const comparing = !firstDifference(s);
  round(c, 500, 280, 1000, 560, 16, "#7f5634");
  for (let bed = 0; bed < 2; bed++) {
    c.save();
    c.translate(500 * bed, 0);
    round(c, 250, 284, 484, 546, 17, "#d1b582");
    const page = c.createLinearGradient(10, 0, 490, 0);
    page.addColorStop(0, bed ? "#daca9f" : paper);
    page.addColorStop(0.1, paper);
    page.addColorStop(0.9, paper);
    page.addColorStop(1, bed ? paper : "#e0cba6");
    round(c, 250, 280, 482, 542, 15, page);
    for (let i = 0; i < 4; i++) stroke(c, `M130 ${90 + i * 96}h340`, line, 1.8);
    specimen(c, bed);
    c.font = "italic 42px Georgia, serif";
    c.fillStyle = ink;
    c.fillText(samples[bed].name, 271, 52, 351);
    column(c, bed);
    for (const { slot, layer, depth } of fields.filter(
      (field) => field.bed === bed,
    )) {
      const y = fieldY(layer),
        value = s.entries[slot];
      round(c, 158, y, 19, 66, 7, observations[layer].color);
      label(c, observations[layer].particle, 236, y - 19, 32, ink);
      label(c, depth + " mm", 236, y + 19, 30, "#735841", 500);
      const selected = s.selected === slot && !comparing;
      round(c, 390, y, 150, 82, 12, selected ? "#306658" : "#e7e5cd");
      c.font = "italic 700 42px Georgia, serif";
      c.fillStyle = selected ? paper : pencil;
      c.fillText(value === null ? "—" : value + "%", 390, y + 2);
    }
    const sum = s.entries
      .slice(bed * 3, bed * 3 + 3)
      .reduce<number>((n, v) => n + (v ?? 0), 0);
    label(c, "Total", 235, 404, 28, ink);
    label(c, sum + "%", 390, 404, 32, pencil);
    if (comparing) {
      round(c, 250, 493, 415, 88, 16, s.sandier === bed ? "#885f40" : ink);
      label(c, samples[bed].name, 250, 493, 38, paper);
    }
    c.restore();
  }
  for (let i = 0; i < 13; i++) {
    const y = 39 + i * 40;
    for (const x of [477, 523]) oval(c, x, y, 8, 8, "#574732");
    stroke(c, `M477 ${y}q23 -10 46 0`, "#77644d", 10);
    stroke(c, `M477 ${y - 2}q23 -10 46 0`, "#f6df9e", 4);
  }
  if (!comparing)
    percentages.forEach((value, i) => {
      const x = keyX(i);
      round(c, x, 495, 137, 86, 16, "#b19e78");
      round(c, x, 490, 137, 86, 16, "#e3e3c9");
      label(c, value + "%", x, 490, 40);
    });
}
