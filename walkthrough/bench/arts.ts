import * as letters from "../../src/activities/movable-alphabet/model";
import * as metal from "../../src/activities/metal-insets/model";
import { figures } from "../../src/activities/metal-insets/geometry";
import * as triangles from "../../src/activities/constructive-triangles/model";
import { lesson } from "./lesson";
import { ivory, red, blue, wood, ink } from "./surface";
export const alphabet = lesson(
  letters,
  (p, s, act) => {
    const tint = (l: string) => ("aeiou".includes(l) ? blue : red);
    p.box(500, 115, 982, 220, 15, wood);
    letters.letters.forEach((letter, i) => {
      const x = 56 + (i % 13) * 74,
        z = i < 13 ? 64 : 165,
        selected = letter === s.selected && s.from === null;
      p.box(x, z, 68, 93, 4, selected ? "#fff0b0" : "#f2dcba", 16);
      if (letters.remaining(s, letter))
        p.label(letter, x, z, 68, selected ? 55 : 22, tint(letter));
      p.hit("Choose " + letter, x, z, 72, 97, () =>
        act({ type: "choose", letter }),
      );
    });
    s.slots.forEach((letter, index) => {
      const x = 60 + (index % 12) * 80,
        z = 290 + Math.floor(index / 12) * 101;
      p.box(x, z + 34, 74, 3, 2, "#a3a586");
      if (letter) {
        if (s.from === index) p.box(x, z, 73, 86, 4, ivory);
        p.label(letter, x, z, 68, 6, tint(letter));
      }
      p.hit(
        "Letter space " + (index + 1) + (letter ? " " + letter : ""),
        x,
        z,
        78,
        94,
        () => act({ type: "slot", index }),
      );
    });
    if (s.selected) p.tool("Return letter", () => act({ type: "return" }));
    p.message =
      "Build a word, read it aloud, then return each letter to its box.";
  },
  [
    ...[..."sun"].flatMap((letter, index): letters.Action[][] => [
      [{ type: "choose", letter }],
      [{ type: "slot", index }],
    ]),
    ...[0, 1, 2].flatMap((index): letters.Action[][] => [
      [{ type: "slot", index }],
      [{ type: "return" }],
    ]),
  ],
);
export const insets = lesson(
  metal,
  (p, s, act) => {
    p.box(336, 280, 482, 482, 5, ivory);
    p.print(
      "paper",
      336,
      280,
      450,
      450,
      6,
      (c) => {
        c.translate(-55, -55);
        c.lineWidth = 4;
        c.lineCap = "round";
        for (const line of s.strokes) {
          c.strokeStyle = line.color;
          c.stroke(new Path2D(metal.linePath(line.points)));
        }
      },
      true,
    );
    const shape = figures[s.figure];
    if (s.tool === "frame")
      p.shape(
        336,
        280,
        [
          [-188, -188],
          [188, -188],
          [188, 188],
          [-188, 188],
        ],
        12,
        "#d6828c",
        7,
        [shape.points],
      );
    if (s.tool === "inset") {
      p.shape(336, 280, shape.points, 12, blue, 7);
      p.disk(336, 280, 16, 30, wood, 19);
    }
    p.hit(
      "Drawing paper",
      336,
      280,
      450,
      450,
      () => {},
      6,
      (phase, x, z) =>
        act(
          phase === "end"
            ? { type: "end" }
            : {
                type: phase === "start" ? "begin" : "point",
                point: [x - 56, z],
              },
        ),
    );
    figures.forEach(({ name, points }, index) => {
      const x = 685 + (index % 2) * 159,
        z = 105 + Math.floor(index / 2) * 139;
      p.box(x, z, 143, 128, 6, index === s.figure ? "#e8b477" : ivory);
      p.shape(
        x,
        z,
        points.map(([a, b]) => [a * 0.33, b * 0.33]),
        8,
        blue,
        7,
      );
      p.hit(name, x, z, 140, 126, () => act({ type: "figure", index }));
    });
    metal.pencils.forEach((color, index) => {
      const x = 632 + index * 63;
      p.box(x, s.color === index ? 466 : 488, 27, 105, 24, color);
      p.hit("Pencil " + (index + 1), x, 480, 60, 120, () =>
        act({ type: "color", index }),
      );
    });
    for (const tool of ["frame", "inset", "away"] as const)
      p.tool(
        tool === "away" ? "Free draw" : tool === "frame" ? "Frame" : "Inset",
        () => act({ type: "tool", tool }),
      );
    if (s.strokes.length) {
      p.tool("Undo", () => act({ type: "undo" }));
      p.tool("Finish", () => act({ type: "finish" }));
    }
    p.message =
      s.tool === "away"
        ? "Choose a frame or draw freely on the paper."
        : "Trace along the blue or pink edge.";
  },
  [
    [{ type: "tool", tool: "frame" }],
    ...Array.from({ length: 6 }, (_, i): metal.Action[] =>
      Array.from({ length: 17 }, (_, j) => {
        const a = ((i * 16 + j) * Math.PI) / 48;
        return {
          type: i + j === 0 ? "begin" : "point",
          point: [280 + 130 * Math.cos(a), 280 + 130 * Math.sin(a)],
        };
      }),
    ),
    [{ type: "end" }, { type: "tool", tool: "away" }],
  ],
);
export const constructive = lesson(
  triangles,
  (p, s, act) => {
    s.pieces.forEach(({ x, y, angle }, index) => {
      const pair = triangles.pairs[Math.floor(index / 2)],
        selected = s.selected === index;
      const [a, b] = pair.edge.map((i) => pair.points[i]),
        cx = x + 50,
        cz = y - 20;
      p.piece(
        "triangle" + index,
        cx,
        cz,
        selected && !triangles.joined(s, index) ? 30 : 4,
        () => {
          p.shape(0, 0, pair.points, 16, pair.color);
          p.box(
            (a[0] + b[0]) / 2,
            (a[1] + b[1]) / 2,
            Math.hypot(b[0] - a[0], b[1] - a[1]),
            7,
            2,
            ink,
            16,
          ).rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
        },
      ).rotation.y = (-angle * Math.PI) / 180;
      p.hit(
        "Triangle " + (index + 1),
        cx,
        cz,
        90,
        90,
        () => act({ type: "select", index }),
        20,
        (phase, x, z) => {
          if (phase === "end" && Math.hypot(x - cx, z - cz) > 10)
            act({ type: "move", index, x: x - 50, y: z + 20, settle: true });
        },
        "triangle" + index,
      );
    });
    if (s.selected !== null) {
      const index = s.selected,
        target = triangles.targetFor(s, index);
      p.tool("Turn left", () => act({ type: "rotate", degrees: -30 }));
      p.tool("Turn right", () => act({ type: "rotate", degrees: 30 }));
      p.tool("Bring together", () =>
        act({ type: "move", index, x: target.x, y: target.y, settle: true }),
      );
    }
    p.message = "Turn and slide the triangles until their black edges meet.";
  },
  [
    [{ type: "select", index: 1 }],
    [{ type: "rotate", degrees: 90 }],
    [{ type: "move", index: 1, x: 180, y: 200, settle: true }],
  ],
);
