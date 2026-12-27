import { seedlings } from "./botany";
import { lesson } from "./lesson";
import { irrigationSession } from "../school/irrigationState";
import { ink, ivory, wood, blue, type Surface } from "./surface";
import {
  apples,
  coins,
  tools,
  tanks,
  beds,
  reading,
  initialState,
  reduce,
  isComplete,
  message,
  money,
  demoSteps,
  restart,
  type State,
  type Action,
} from "../../src/activities/community/model";

type Move = (a: Action) => void;
function garden(p: Surface, s: State, act: Move) {
  const { levels, lost, left } = reading(s);
  p.box(207, 122, 340, 185, 20, "#814b38");
  for (let i = 0; i < 11; i++)
    p.box(56 + i * 30, 122, 10, 185, 10, "#b3674a", 20);
  p.label("10 m²", 205, 119, 50, 33, ivory);
  p.box(208, 220, 346, 18, 18, ink);
  p.box(110, 265, 18, 90, 18, ink);
  p.box(215, 355, 210, 14, 10, s.connected ? blue : "#b8b59f");
  tanks.forEach((capacity, i) => {
    const x = 110 + 210 * i;
    p.disk(x, 355, 88, 48, "#305c56");
    p.disk(x, 355, 79, 3, "#183830", 48);
    if (levels[i]) p.disk(x, 355, 77, 4, "#5ba0bd", 52);
    p.label(
      s.rained ? levels[i] + " L" : capacity + " L",
      x,
      355,
      39,
      58,
      ivory,
    );
    p.box(x, 480, 156, 22, 6, ivory);
    if (levels[i])
      p.box(
        x - 78 + (78 * levels[i]) / capacity,
        480,
        (156 * levels[i]) / capacity,
        21,
        5,
        blue,
        7,
      );
  });
  if (!s.rained)
    p.hit(
      s.connected ? "Unlink tanks" : "Link tanks",
      320,
      355,
      170,
      170,
      () => act("connect"),
      53,
    );
  if (lost) p.label("Overflow", 220, 519, 36, 3, "#91382a");
  beds.forEach((capacity, i) => {
    const z = 138 + i * 274,
      w = capacity * 10;
    p.box(714, z, w + 28, 219, 23, wood);
    p.box(714, z, w, 190, 5, "#916245", 23);
    for (let n = 0; n < capacity / 10; n++) {
      const x = 714 - w / 2 + 50 + n * 100;
      if (n < s.delivered[i] / 10) p.box(x, z, 99, 188, 4, "#49372c", 29);
      for (const dir of [-1, 1]) {
        const leaf = p.ball(
          x + dir * 13,
          z - 26,
          32,
          dir === 1 ? "#65893d" : "#92ae54",
          34,
        );
        leaf.scale.set(0.6, 0.32, 1.18);
        leaf.rotation.y = dir * 0.6;
      }
    }
    p.label(
      (i ? "B" : "A") + " · " + capacity / 10 + " m²",
      714,
      z + 55,
      37,
      39,
      ivory,
    );
    if (s.rained && !lost && left)
      p.hit(
        "Water bed " + (i ? "B" : "A"),
        714,
        z,
        w,
        208,
        () => act(`bed-${i}`),
        37,
      );
  });
}
function shop(p: Surface, s: State, act: Move) {
  const r = reading(s);
  if (s.sale) {
    p.box(500, 152, 920, 246, 14, ivory);
    p.label(s.order + " g  ×  €4.50/kg", 500, 88, 46, 16);
    p.label(money(r.price) + "   ·   Paid €5", 500, 158, 46, 16);
    p.label("Change " + money(r.returned), 500, 225, 38, 16, blue);
    p.box(500, 407, 962, 204, 18, "#76553a");
    coins.forEach((c, i) => {
      const x = 106 + i * 157;
      p.disk(x, 407, 72, 8, "#402e23", 18);
      p.disk(x, 407, 63, 18, c === 5 ? "#cf875d" : "#dfbd68", 26);
      if (i < 2) p.disk(x, 407, 49, 3, "#e1e2d4", 45);
      p.label(c >= 100 ? "€" + c / 100 : c + "c", x, 407, 38, 50);
      if (r.balance > 0)
        p.hit("Give " + money(c), x, 407, 144, 170, () => act(`coin-${c}`), 47);
    });
    return;
  }
  p.box(238, 280, 432, 500, 24, "#a67041");
  p.box(238, 280, 398, 465, 9, wood, 24);
  p.box(737, 284, 463, 485, 36, "#54837c");
  p.disk(737, 229, 184, 30, "#bac8bd", 36);
  p.disk(737, 229, 172, 8, ivory, 66);
  p.box(737, 455, 354, 90, 10, "#16352f", 36);
  p.label(r.net + " g", 737, 455, 57, 48, "#dcfac2");
  apples.forEach((weight, i) => {
    const picked = s.picked.includes(i),
      x = (picked ? 737 : 238) + (i % 2 ? 1 : -1) * (picked ? 88 : 98),
      z = (picked ? 243 : 271) + (Math.floor(i / 2) - 1) * (picked ? 111 : 150);
    const y = picked ? 74 : 33;
    const grams = weight + " g";
    p.piece("fruit" + i, x, z, y, () => {
      const size = 43 + (weight - 125) * 0.09;
      p.ball(
        0,
        0,
        size,
        i % 3 === 0 ? "#a8b34e" : i % 3 === 1 ? "#c0442f" : "#ae3024",
      );
      p.disk(0, 0, 5, 22, "#563824", size * 2 - 4);
      const leaf = p.ball(14, -6, 12, "#577939", size * 2);
      leaf.scale.set(1.6, 0.38, 0.76);
      leaf.rotation.y = 0.35;
      // Attach the tag to the fruit, including during the demonstration
      // when the transparent interaction buttons are hidden.
      p.print("weight-" + weight, 0, 40, 154, 54, size * 2 + 5, (c) => {
        c.fillStyle = ink;
        c.beginPath();
        c.roundRect(0, 0, 154, 54, 18);
        c.fill();
        c.fillStyle = ivory;
        c.font = "700 41px system-ui, sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(grams, 77, 25, 137);
      });
    });
    const button = p.hit(
      (picked ? "Remove" : "Weigh") + " apple " + (i + 1),
      x,
      z + 10,
      picked ? 165 : 182,
      picked ? 106 : 139,
      () => act(`apple-${i}`),
      y + 80,
    );
    button.setAttribute("aria-description", grams);
    button.disabled = !r.zeroed;
  });
}
function project(id: State["id"]) {
  return lesson<State, Action>(
    {
      initialState: (order) => ({
        ...initialState(id),
        order: id === "market" && order === 600 ? 600 : 500,
      }),
      restart,
      session: id === "rainwater" ? irrigationSession : undefined,
      reduce,
      isComplete,
      checkWork: (s) => message(s, true),
    },
    (p, s, act) => {
      if (s.id === "market") p.order = s.order;
      p.message = message(s);
      for (const [a, label] of tools(s)) p.tool(label, () => act(a));
      if (id === "light" || id === "gravity") seedlings(p, { ...s, id });
      else if (id === "rainwater") garden(p, s, act);
      else shop(p, s, act);
    },
    (s) => demoSteps(s).map((a) => [a]),
  );
}
export const light = project("light"),
  gravity = project("gravity"),
  rainwater = project("rainwater"),
  market = project("market");
