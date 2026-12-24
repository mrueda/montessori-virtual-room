import { shoot, type Observation } from "../../src/activities/community/botany";
import { ink, ivory, type Surface } from "./surface";

export function seedlings(p: Surface, s: Observation) {
  for (const control of [true, false]) {
    const x = control ? 245 : 755,
      z = 382;
    const tilt = control || s.id === "light" ? 0 : s.direction;
    const cx = x - tilt * 48,
      cz = z + (tilt ? 0 : 48);
    p.box(x, 280, 478, 534, 7, ivory);
    p.label(control ? "Control" : "Day " + s.days.length, x, 526, 38, 10);
    p.piece("pot" + x, cx, cz, 10, () => {
      p.shape(
        0,
        0,
        [
          [-61, -43],
          [61, -43],
          [45, 43],
          [-45, 43],
        ],
        28,
        "#bc633d",
      );
      p.box(0, -41, 145, 22, 32, "#d58554");
      p.box(0, -48, 113, 9, 38, "#654633");
    }).rotation.y = (-tilt * Math.PI) / 2;
    const points = shoot(s, control);
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [u, v] = points[i];
      p.box(
        x + (a + u) / 2,
        z + (b + v) / 2,
        12,
        Math.hypot(u - a, v - b) + 6,
        10,
        "#507334",
        17,
      ).rotation.y = -Math.atan2(u - a, b - v);
      if (i === 1 || i === points.length - 1)
        for (const d of [-1, 1]) {
          const leaf = p.ball(
            x + u + 23 * d,
            z + v - 12,
            24,
            d === 1 ? "#548347" : "#83a34a",
            5,
          );
          leaf.scale.set(1.37, 0.35, 0.64);
          leaf.rotation.y = d * 0.55;
        }
    }
    if (s.id === "light") {
      const side = control ? 0 : s.direction;
      p.piece("lamp" + x, x + 195 * side, side ? 180 : 59, 12, () => {
        p.shape(
          0,
          0,
          [
            [-23, -24],
            [23, -24],
            [55, 20],
            [-55, 20],
          ],
          25,
          ink,
        );
        p.box(0, 27, 84, 12, 22, "#f2b949");
        for (const d of [-1, 0, 1])
          p.box(d * 37, 54, 6, 26, 6, "#efb444").rotation.y = d * 0.34;
      }).rotation.y = (-side * Math.PI) / 2;
    } else {
      p.label("↓", x, 69, 67, 12, "#547687");
    }
  }
}
