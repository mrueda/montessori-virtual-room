import * as map from "../../src/activities/world-puzzle-map/model";
import * as forms from "../../src/activities/land-water-forms/model";
import { outlines } from "../../src/activities/land-water-forms/geometry";
import { formPairs } from "../../src/content/en/expansion";
import { lesson } from "./lesson";
import { wood, ivory, type Point } from "./surface";
export const world = lesson(
  map,
  (p, s, act) => {
    const scale = 0.72;
    p.box(500, 151, 603, 302, 17, wood);
    p.box(500, 151, 576, 288, 3, "#90bed4", 17);
    p.print("sockets", 500, 151, 576, 288, 21, (c) => {
      c.scale(scale, scale);
      c.fillStyle = "#d8c39b";
      for (const piece of map.continents) c.fill(new Path2D(piece.path));
    });
    map.continents.forEach(({ knob, name, path, color }, index) => {
      const { x, y, home, lifted } = s.pieces[index],
        selected = s.selected === index;
      const a = 212 + knob[0] * scale,
        b = 7 + knob[1] * scale;
      const cx = a + x * scale,
        cz = b + y * scale;
      p.piece("map" + index, cx, cz, home ? 23 : selected ? 54 : 5, () => {
        p.print(name, 500 - a, 151 - b, 576, 288, 1, (c) => {
          c.scale(scale, scale);
          const shape = new Path2D(path);
          c.lineWidth = 2;
          c.strokeStyle = "#724c35";
          c.stroke(shape);
          c.fillStyle = color;
          c.fill(shape);
        });
        p.disk(0, 0, 10, 20, lifted && home ? ivory : wood, 2);
        p.ball(0, 0, 11, wood, 18);
      });
      if (!home) {
        p.disk(a, b, 13, 2, "#98683d", 22);
        p.hit(
          "Fit " + name,
          a,
          b,
          55,
          49,
          () => act({ type: "try", socket: index }),
          24,
        );
      }
      p.hit(
        (home ? "Lift " : "Select ") + name,
        cx,
        cz,
        55,
        51,
        () => act({ type: home ? "lift" : "select", index }),
        home ? 47 : 54,
      );
    });
    if (s.selected !== null && !s.pieces[s.selected].home)
      p.tool("Move aside", () => act({ type: "lift", index: s.selected! }));
    p.message =
      s.selected === null
        ? "Lift a continent by its knob."
        : map.continents[s.selected].name +
          " · " +
          (s.pieces[s.selected].home
            ? "Choose another continent."
            : "Touch the matching opening.");
  },
  [[{ type: "lift", index: 2 }], [{ type: "try", socket: 2 }]],
);
export const water = lesson(
  forms,
  (p, s, act) => {
    const pair = formPairs[s.pair];
    for (const side of [0, 1] as const) {
      const x = 234 + side * 436;
      p.box(x, 277, 402, 402, 20, wood);
      p.box(
        x,
        277,
        366,
        366,
        3,
        s.levels[side] ? "#64a4bf" : "#98734e",
        20 + s.levels[side] * 0.6,
      );
      const scale = (list: Point[]): Point[] =>
        list.map(([a, b]) => [a * 183, b * 183]);
      for (const { outer, holes } of outlines(s.pair, side))
        p.shape(x, 277, scale(outer), 26, "#bd8753", 21, holes?.map(scale));
      p.label(pair.names[side], x, 524, 34);
      if (s.held)
        p.hit("Pour into " + pair.names[side], x, 277, 399, 398, () => {
          act(
            { type: "target", side },
            { type: "tilt", value: 50 },
            ...Array.from({ length: 15 }, () => ({ type: "tick" }) as const),
            { type: "tilt", value: 0 },
          );
        });
      else if (s.levels[side])
        p.hit("Empty " + pair.names[side], x, 277, 390, 390, () =>
          act({ type: "empty", side }),
        );
    }
    const x = s.target === null ? 936 : 234 + s.target * 436,
      z = s.target === null ? 277 : 78;
    p.piece("jug", x, z, s.held ? 110 : 3, () => {
      p.box(0, 49, 28, 66, 21, ivory, 41);
      p.disk(0, 0, 49, 88, ivory);
      p.disk(0, 0, 40, 2, "#6199af", 88);
      p.shape(
        0,
        -40,
        [
          [-15, 0],
          [0, -30],
          [15, 0],
        ],
        15,
        ivory,
        74,
      );
    }).rotation.x = s.target === null ? 0 : 0.62;
    p.hit(
      s.held ? "Return pitcher" : "Pick up pitcher",
      x,
      z,
      112,
      140,
      () => act({ type: s.held ? "return" : "pick" }),
      s.held ? 180 : 80,
    );
    if (s.held) p.tool("Set down", () => act({ type: "return" }));
    else if (s.spill) p.tool("Wipe spill", () => act({ type: "wipe" }));
    p.tool("Next pair", () => act({ type: "pair", index: (s.pair + 1) % 3 }));
    p.message = s.held
      ? "Touch a tray to pour. Set the pitcher down when finished."
      : "Pick up the pitcher to fill each water recess.";
  },
  [
    [{ type: "pick" }],
    [{ type: "target", side: 0 }],
    [
      { type: "tilt", value: 50 },
      ...Array.from({ length: 15 }, () => ({ type: "tick" }) as const),
      { type: "tilt", value: 0 },
    ],
    [{ type: "return" }],
  ],
);
