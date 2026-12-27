import { organs } from "../../../content/en/biology";
import { route, type Heart } from "./model";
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

const blue = "#205f84",
  red = "#af3942";

// The chambers are shown from the front. Pulmonary and systemic vessels
// follow separate loops around the plate to make both routes traceable.
function lungs(c: Context) {
  c.save();
  c.translate(138, 162);
  const trachea = "M0 -120 L0 -32";
  stroke(c, trachea, "#926348", 26);
  stroke(c, trachea, "#f2cfac", 20);
  for (let i = 0; i < 8; i++)
    stroke(c, `M-11 ${-117 + 11 * i}h22`, "#b98465", 3);
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    path(
      c,
      "M18 -33 C20 -112 76 -132 102 -4 C114 42 122 131 93 119 C54 101 14 114 9 75 Q6 27 18 -33",
      light(c, 75, -40, 170, "#ffcfb3", "#b35153"),
      "#984446",
      4,
    );
    stroke(c, "M102 25 Q65 72 16 70", "#ae464a9e", 3);
    if (sign === -1) stroke(c, "M100 21 Q63 32 19 24", "#ae464a9e", 3);
    stroke(c, "M0 -35 Q17 -3 44 12", "#8c5141", 17);
    stroke(c, "M0 -35 Q17 -3 44 12", "#f2cea7", 11);
    for (let i = 0; i < 7; i++) {
      const endX = 61 + 28 * Math.sin(0.53 * i),
        endY = -65 + i * 26;
      stroke(c, `M41 8 Q57 16 ${endX} ${endY}`, "#8c433c", 4.4);
      stroke(c, `M41 8 Q57 16 ${endX} ${endY}`, "#f8d7b2", 2);
      for (let j = -1; j < 2; j++) {
        stroke(
          c,
          `M${endX} ${endY} l${j * 9} ${i < 3 ? -12 : 9}`,
          "#b04b4c",
          1.4,
        );
        oval(c, endX + j * 9, endY + (i < 3 ? -12 : 9), 3, 3, "#ffe1c198");
      }
    }
    c.restore();
  }
  c.restore();
}
function body(c: Context) {
  // Schematic tissue bed with mirrored arteries and veins, seen from the front.
  path(
    c,
    "M843 129 C844 119 828 115 828 78 C828 33 893 32 893 80 C894 118 877 117 878 129 Q880 137 920 151 Q932 155 937 205 L960 294 Q951 323 938 299 L909 215 Q888 275 913 315 L901 480 L917 495 Q919 505 881 499 L861 343 L843 499 Q797 505 821 486 L825 480 L810 315 Q834 246 813 215 L786 298 Q765 316 763 292 L789 185 Q796 155 805 149 Q843 137 843 129",
    light(c, 835, 142, 366, "#f4d0a6", "#c48b66"),
    "#97644d",
    3.5,
  );
  for (const sign of [-1, 1]) {
    c.save();
    c.translate(861, 0);
    c.scale(sign, 1);
    const color = sign === 1 ? blue : red;
    stroke(
      c,
      "M8 253 L9 148 L9 89 M8 175 Q51 151 56 194 L88 285 M8 253 Q6 283 24 316 L32 480",
      color,
      7,
    );
    for (let i = 0; i < 5; i++) {
      const yy = 171 + i * 21;
      stroke(c, `M8 ${yy}q24 -12 29 5 M32 ${347 + 26 * i}l-9 10`, color, 2.4);
      stroke(c, `M9 99 q${i * 4} -10 ${i * 4 - 7} -28`, color, 1.8);
    }
    c.restore();
  }
}
const channels = [
  [
    "M869 246 C888 299 804 332 764 419 S636 518 502 518 C233 518 279 442 274 291 Q274 221 313 222",
    blue,
    279,
    357,
    -1.62,
  ],
  ["M382 265 Q390 289 403 322", blue, 391, 298, 1.23],
  [
    "M462 331 C480 313 490 277 485 204 C482 51 469 34 370 34 C231 28 259 125 205 152",
    blue,
    293,
    59,
    2.47,
  ],
  ["M203 202 C258 175 261 88 365 88 C506 88 514 128 568 171", red, 361, 88, 0],
  ["M612 257 Q605 286 599 326", red, 605, 292, 1.74],
  [
    "M549 332 Q518 297 530 201 C539 103 543 35 622 35 C729 35 710 163 757 194 Q779 212 853 209",
    red,
    733,
    149,
    1.17,
  ],
] as const;
function vessel(c: Context, index: number, step: number) {
  const [d, color, x, y, angle] = channels[index];
  const traced = index < step;
  stroke(c, d, "#fff9e9", 28);
  stroke(c, d, color, 22);
  stroke(c, d, traced ? "#ffffff19" : "#ffffff75", 16);
  stroke(c, d, "#ffffff2e", 6);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  oval(c, 0, 0, 17, 17, color);
  stroke(c, "M-4 -8 L5 0 L-4 8", "#fffbea", 4.3);
  c.restore();
}
function chambers(c: Context) {
  path(
    c,
    "M344 137 Q382 107 457 142 C542 177 561 107 653 133 Q735 155 709 279 C703 372 665 487 596 489 C553 507 354 464 314 349 C293 285 257 185 344 137",
    light(c, 405, 177, 351, "#f6b198", "#903437"),
    "#71363a",
    5,
  );
  path(
    c,
    "M319 256 C279 155 381 108 441 180 Q467 236 419 271 Q373 306 319 256",
    light(c, 366, 199, 92, "#498fb0", "#174664"),
    "#f4bec3",
    4,
  );
  path(
    c,
    "M354 330 Q424 281 465 318 Q485 355 516 455 Q423 450 357 378 Q344 358 354 330",
    light(c, 405, 355, 95, "#4388a8", "#174664"),
    "#efbfc1",
    4,
  );
  path(
    c,
    "M561 156 C650 101 730 196 661 260 Q589 294 546 250 Q524 203 561 156",
    light(c, 613, 186, 87, "#c64c4b", "#8d2834"),
    "#ffc3ac",
    4,
  );
  path(
    c,
    "M541 323 Q594 281 655 310 Q678 351 636 427 Q579 504 555 401 Q536 359 541 323",
    light(c, 607, 345, 95, "#cd5a4f", "#8b2332"),
    "#ffc5a4",
    4,
  );
  for (let i = 0; i < 9; i++) {
    const y = 347 + 10 * i;
    stroke(c, `M${680 - i * 2} ${y}l9 5`, "#ffc5a454", 3);
    stroke(c, `M${490 + i * 4} ${y}l11 -2`, "#ffc5a454", 3);
  }
}
export function drawHeart(c: Context, s: Heart) {
  lungs(c);
  body(c);
  chambers(c);
  for (let i = 0; i < channels.length; i++) vessel(c, i, s.step);
  for (const [x, y, text] of [
    [385, 226, "Right"],
    [416, 369, "Right"],
    [610, 217, "Left"],
    [605, 370, "Left"],
  ] as const) {
    const upper = y < 300;
    round(
      c,
      x,
      y,
      upper ? 126 : 153,
      66,
      23,
      text === "Right" ? "#184f70" : "#962935",
    );
    label(c, text, x, y - 14, 29, "#fffbea", 700);
    label(c, upper ? "atrium" : "ventricle", x, y + 15, 28, "#fffbea");
  }
  label(c, "Lungs", 139, 317, 36);
  label(c, "Body tissues", 860, 525, 31);
  for (const [y, color, text] of [
    [412, blue, "Less O₂"],
    [471, red, "More O₂"],
  ] as const) {
    oval(c, 55, y, 12, 12, color);
    label(c, text, 152, y, 31, color);
  }
  const positions = {
    body: [862, 247],
    ra: [375, 160],
    rv: [447, 433],
    lungs: [144, 219],
    la: [628, 151],
    lv: [598, 435],
  };
  const [x, y] = positions[route[s.step]];
  oval(c, x, y, 31, 31, "#54392066");
  oval(c, x, y - 2, 29, 29, "#fff9dc");
  oval(c, x, y - 2, 24, 24, "#e5af48");
  oval(c, x, y - 2, 20, 20, light(c, x - 4, y - 8, 20, "#ff8470", "#8f202a"));
  oval(c, x, y - 2, 12, 9, "#a33332");
  oval(c, x - 5, y - 14, 6, 2.4, "#fff9e9b5", -0.31);
  if (s.inspected && s.inspected !== route[s.step]) {
    const [ix, iy] = positions[s.inspected];
    round(c, 500, 521, 355, 53, 24, "#fff9e6");
    label(c, organs[s.inspected].name, 500, 522, 30, ink);
    oval(c, ix, iy, 12, 12, "#f8d78e");
  }
}
