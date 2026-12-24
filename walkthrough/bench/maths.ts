import * as stamps from "../../src/activities/stamp-game/model";
import * as board from "../../src/activities/checkerboard/model";
import * as fractions from "../../src/activities/fraction-insets/model";
import * as counters from "../../src/activities/cards-counters/model";
import { lesson } from "./lesson";
import { ivory, red, blue, wood, ink } from "./surface";
const places = ["#46855f", blue, red];
export const stampGame = lesson(
  stamps,
  (p, s, act) => {
    const problem = stamps.problems[s.problem];
    p.label("+", 84, 50, 48);
    p.box(527, 303, 910, 431, 8, "#9db7a1");
    stamps.values.forEach((value, column) => {
      const x = 246 + column * 200,
        color = places[(3 - column) % 3];
      p.box(x, 48, 140, 62, 11, color);
      p.label(value, x, 48, 35, 13, ivory);
      for (const row of [0, 1] as const) {
        if (s.merged && row === 1) break;
        const z = s.merged ? 300 : 195 + row * 210,
          count = s.merged ? s.result[column] : s.rows[row][column];
        if (column === 0) p.label(s.merged ? "=" : problem[row], 83, z, 36, 14);
        p.box(x, z, 194, s.merged ? 396 : 196, 3, "#f2e7ce", 8);
        for (let i = 0; i < count; i++) {
          const a = x - 55 + (i % 3) * 55,
            b = z - (s.merged ? 143 : 58) + Math.floor(i / 3) * 51;
          p.box(a, b, 49, 46, 9, color, 11);
          p.label(value, a, b, value === 1000 ? 17 : 23, 21, ivory);
        }
        if (s.merged) {
          p.label(count, x, 471, 32, 14);
          if (count >= 10 && column > 0)
            p.hit("Exchange ten " + value, x, z, 192, 380, () =>
              act({ type: "exchange", column }),
            );
        } else {
          for (const type of ["add", "remove"] as const) {
            const sign = type === "add" ? 1 : -1;
            p.label(sign === 1 ? "+" : "−", x + sign * 50, z + 72, 35, 16);
            p.hit(
              (sign === 1 ? "Add " : "Remove ") + value + " row " + (row + 1),
              x + sign * 48,
              z + 72,
              94,
              53,
              () => act({ type, row, column }),
            );
          }
        }
      }
    });
    p.message = s.merged
      ? "Touch a group of ten to exchange it. Record the sum."
      : "Use + and − to build both numbers with stamps.";
    p.tool(s.merged ? "Separate" : "Combine", () =>
      act({ type: s.merged ? "separate" : "merge" }),
    );
    if (s.merged)
      p.answer = {
        value: s.answer,
        set: (value) => act({ type: "answer", value }),
      };
    p.tool("Next sum", () =>
      act({ type: "problem", index: (s.problem + 1) % 3 }),
    );
  },
  [
    [{ type: "add", column: 0, row: 0 }],
    [{ type: "add", column: 1, row: 0 }],
    [{ type: "add", column: 1, row: 0 }],
  ],
);
const beads = [
  red,
  "#438157",
  "#e38fb4",
  "#d8b337",
  "#72b9d1",
  "#885d9b",
  ivory,
  "#96583d",
  "#28302c",
];
export const checkerboard = lesson(
  board,
  (p, s, act) => {
    const [a, b] = board.problems[s.problem];
    p.box(474, 213, 922, 415, 10, wood);
    s.cells.forEach((bars, index) => {
      const col = index % 9,
        row = Math.floor(index / 9),
        x = 877 - col * 100,
        z = 363 - row * 100;
      p.box(x, z, 99, 99, 5, places[board.power(index) % 3], 10);
      if (s.selected === index) p.box(x, z, 92, 92, 2, "#f3d9a1", 15);
      if (!row && board.digit(a, col)) p.label(board.digit(a, col), x, 445, 36);
      if (!col && board.digit(b, row)) p.label(board.digit(b, row), 965, z, 36);
      bars.forEach((bar, i) => {
        const start = x - 38 + (i % 9) * 9.5;
        for (let j = 0; j < bar.value; j++)
          p.ball(
            start,
            z + 38 - j * 9.5,
            4.7,
            beads[bar.value - 1],
            18 + Math.floor(i / 9) * 10,
          );
      });
      if (s.original && bars.length)
        p.label(board.sum(bars), x, z, 32, 46, ink);
      p.hit("Square " + (index + 1), x, z, 97, 96, () =>
        act({ type: "select", index }),
      );
    });
    if (!s.original) {
      beads.forEach((color, i) => {
        const value = i + 1,
          x = 79 + i * 104;
        p.box(x, 511, 97, 76, 6, s.bar === value ? "#efc378" : ivory);
        for (let j = 0; j < value; j++)
          p.ball(x + (j - i / 2) * 10, 494, 5, color, 6);
        p.label(value, x, 526, 27, 9);
        p.hit("Bead bar " + value, x, 511, 98, 78, () =>
          act({ type: "bar", value }),
        );
      });
      p.tool("Add bar", () => act({ type: "add" }));
      p.tool("Remove", () => act({ type: "remove" }));
      p.tool("Gather", () => act({ type: "gather" }));
    } else {
      p.tool("Exchange", () => act({ type: "exchange" }));
      p.tool("Separate", () => act({ type: "separate" }));
      p.answer = {
        value: s.answer,
        set: (value) => act({ type: "answer", value }),
      };
    }
    p.message =
      a +
      " × " +
      b +
      " · " +
      (s.original
        ? "Exchange groups of ten and record the product."
        : "Choose a square and a bar, then add a bar for each repetition.");
    p.tool("Next product", () =>
      act({ type: "problem", index: (s.problem + 1) % 3 }),
    );
  },
  [
    [{ type: "bar", value: 3 }],
    [{ type: "add" }],
    [{ type: "add" }],
    [{ type: "select", index: 1 }],
    [{ type: "bar", value: 2 }],
    [{ type: "add" }],
    [{ type: "add" }],
  ],
);
export const fractionInsets = lesson(
  fractions,
  (p, s, act) => {
    const [num, den] = fractions.targets[s.target];
    for (const x of [272, 728]) {
      p.box(x, 224, 418, 418, 14, "#48876a");
      p.disk(x, 224, 186, 4, "#e7d4a9", 14);
      let start = 0;
      const parts: number[] = x === 272 ? Array(num).fill(den) : s.pieces;
      for (const d of parts) {
        const angle = start * 2 * Math.PI;
        p.disk(x, 224, 184, 15, red, 18, 1 / d).rotation.y =
          -angle - (2 * Math.PI) / d;
        const mid = angle + Math.PI / d;
        p.disk(
          x + Math.sin(mid) * 112,
          224 - Math.cos(mid) * 112,
          10,
          23,
          wood,
          33,
        );
        start += 1 / d;
      }
    }
    p.hit("Place fraction", 728, 224, 390, 390, () => act({ type: "place" }));
    for (let i = 1; i <= 10; i++) {
      const x = i * 96 - 28;
      p.box(x, 500, 89, 87, 9, i === s.selected ? "#e8b872" : ivory);
      p.label("1/" + i, x, 500, 31, 11, red);
      p.hit("Choose 1/" + i, x, 500, 92, 88, () =>
        act({ type: "select", denominator: i }),
      );
    }
    p.message =
      "Match " +
      num +
      "/" +
      den +
      " using equal pieces of another size. Touch the right inset to place each piece.";
    if (s.pieces.length)
      p.tool("Lift last piece", () =>
        act({ type: "remove", index: s.pieces.length - 1 }),
      );
    p.tool("Next fraction", () =>
      act({ type: "target", index: (s.target + 1) % 3 }),
    );
  },
  [
    [{ type: "select", denominator: 4 }],
    [{ type: "place" }],
    [{ type: "place" }],
  ],
);
export const cards = lesson(
  counters,
  (p, s, act) => {
    const order = [5, 3, 7, 9, 1, 6, 2, 8, 10, 4];
    p.box(500, 63, 990, 115, 8, wood);
    s.cards.forEach((n, column) => {
      const x = 68 + column * 96,
        value = order[column];
      if (!s.cards.includes(value)) {
        p.piece("card" + value, x, 64, s.selected === value ? 46 : 10, () => {
          p.box(0, 0, 81, 92, 9, s.selected === value ? "#ffdd9c" : ivory);
          p.label(value, 0, 0, 54, 10, red);
        });
        p.hit(
          "Choose " + value,
          x,
          64,
          90,
          100,
          () => act({ type: "select", value }),
          16,
          (phase, a, b) => {
            if (phase !== "end") return;
            const dest = Math.round((a - 68) / 96);
            if (dest >= 0 && dest < 10 && Math.abs(b - 191) < 60)
              act({ type: "select", value }, { type: "card", column: dest });
            else act();
          },
          "card" + value,
        );
      }
      if (n)
        p.piece("card" + n, x, 191, 4, () => {
          p.box(0, 0, 81, 92, 9, ivory);
          p.label(n, 0, 0, 54, 10, red);
        });
      else p.box(x, 191, 82, 94, 3, "#cabd9c");
      p.hit("Card position " + (column + 1), x, 191, 90, 100, () =>
        act({ type: "card", column }),
      );
      if (n)
        s.counters[column].forEach((used, slot) => {
          const a = x + ((slot % 3) - 1) * 29,
            z = 282 + Math.floor(slot / 3) * 59;
          p.disk(a, z, used ? 14 : 4, used ? 10 : 2, used ? red : "#ae9e83");
          p.hit(
            "Column " +
              (column + 1) +
              " row " +
              (1 + Math.floor(slot / 3)) +
              " " +
              ["left", "middle", "right"][slot % 3],
            a,
            z,
            29,
            55,
            () => act({ type: "counter", column, slot }),
            5,
          );
        });
    });
    p.message = s.cards.every(Boolean)
      ? "Lay out pairs and center any single counter. " +
        counters.remaining(s) +
        " left."
      : "Choose a numeral, then touch a place in the row.";
  },
  [
    ...Array.from({ length: 10 }, (_, column): counters.Action[][] => [
      [{ type: "select", value: column + 1 }],
      [{ type: "card", column }],
    ]).flat(),
    // Show one, a pair, and a pair with a single underneath.
    ...[1, 2, 3].flatMap((value) =>
      counters
        .expectedSlots(value)
        .map((slot): counters.Action[] => [
          { type: "counter", column: value - 1, slot },
        ]),
    ),
  ],
);
