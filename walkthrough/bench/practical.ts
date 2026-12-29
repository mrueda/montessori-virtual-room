import * as order from "../../src/activities/ordered-sequence/model";
import * as numbers from "../../src/activities/number-rods/model";
import * as puzzle from "../../src/activities/shape-puzzle/model";
import * as transfer from "../../src/activities/transferring/model";
import * as place from "../../src/activities/table-setting/model";
import {
  transferCheck,
  puzzleCheck,
  sequenceCheck,
} from "../../src/activities/shared/checkWork";
import { rodColors, shapeColors } from "../../src/content/materialColors";
import { wood, ivory, red, type Surface } from "./surface";
import { lesson } from "./lesson";
function sequence(
  p: Surface,
  s: order.OrderedSequenceState,
  act: (...actions: order.OrderedSequenceAction[]) => void,
  mode: "number" | "stair" | "red",
) {
  const stair = mode === "stair";
  p.box(745, 280, 476, 544, 3, "#a4b9a4");
  let edge = 42;
  for (const size of order.initialState().loose) {
    const index = s.placed.indexOf(size),
      placed = index >= 0,
      selected = s.selected === size;
    const d = stair ? size * 7 : 32;
    const z = placed
      ? stair
        ? 42 + s.placed.slice(0, index).reduce((a, b) => a + b * 7, 0) + d / 2
        : index * 50 + 52
      : edge + d / 2;
    edge += d + (stair ? 13 : 18);
    const x = placed ? 530 : 30,
      w = stair ? 414 : size * 43;
    p.piece("rod" + size, x + w / 2, z, selected ? 44 : 4, () => {
      if (mode === "number")
        for (let i = 0; i < size; i++)
          p.box(-w / 2 + i * 43 + 21.5, 0, 43, d, d, rodColors[i % 2]);
      else p.box(0, 0, w, d, d, stair ? "#86492e" : red);
    });
    p.hit(
      (placed ? "Return " : "Select ") + (stair ? "prism " : "rod ") + size,
      x + w / 2,
      z,
      w,
      d + 5,
      () => act({ type: placed ? "return" : "select", size }),
      d + (selected ? 44 : 4),
      (phase, dx, dz) => {
        if (phase !== "end") return;
        if (!placed && dx >= 507 && dx <= 985 && dz >= 5 && dz <= 555) {
          if (selected) act({ type: "place" });
          else act({ type: "select", size }, { type: "place" });
        } else if (placed && dx < 495) act({ type: "return", size });
        else act();
      },
      "rod" + size,
    );
  }
  if (s.selected) {
    const z = stair
      ? 42 + s.placed.reduce((a, b) => a + b * 7, 0) + s.selected * 3.5
      : 52 + s.placed.length * 50;
    p.box(745, z, 432, stair ? s.selected * 7 : 32, 2, "#dbe1bf", 4);
    p.hit("Place on mat", 745, (z + 547) / 2 - 8, 470, 547 - z + 36, () =>
      act({ type: "place" }),
    );
  }
  p.message = s.selected
    ? "Touch the open mat to place the piece."
    : stair
      ? "Build from thickest to thinnest."
      : "Arrange the rods from longest to shortest.";
}
// Compare and align the full series before the learner resumes.
const steps = [...order.sequenceSizes]
  .reverse()
  .flatMap((size): order.OrderedSequenceAction[][] => [
    [{ type: "select", size }],
    [{ type: "place" }],
  ]);
const ordered = { ...order, checkWork: sequenceCheck };
export const rods = lesson(
  ordered,
  (p, s, act) => sequence(p, s, act, "red"),
  steps,
);
export const stair = lesson(
  ordered,
  (p, s, act) => sequence(p, s, act, "stair"),
  steps,
);
export const numberRods = lesson<
  numbers.NumberRodsState,
  numbers.NumberRodsAction
>(
  numbers,
  (p, s, act) => {
    sequence(p, s, act, "number");
    if (s.selected)
      p.tool("Count sections", () =>
        act(
          { type: "count-rod", size: s.selected! },
          { type: "show-name" },
          { type: "select", size: s.selected! },
        ),
      );
    if (
      s.placed.length < 9 &&
      (s.countingRod !== 1 || s.touches.length || s.named)
    ) {
      const n = s.countingRod;
      for (let index = 0; index < n; index++) {
        const x = 530 + index * 44;
        p.box(x, 535, 44, 40, 12, rodColors[index % 2], 6);
        if (s.touches.includes(index)) p.disk(x, 535, 7, 3, ivory, 20);
        p.hit(
          "Touch section " + (index + 1),
          x,
          535,
          44,
          40,
          () => act({ type: "touch-section", index }),
          20,
        );
      }
      p.message = numbers.quantityObservation(s);
      p.tool("Repeat count", () => act({ type: "repeat-count" }));
    }
  },
  steps,
);
export const transferring = lesson(
  { ...transfer, checkWork: transferCheck },
  (p, s, act) => {
    p.box(500, 280, 960, 470, 14, wood);
    for (const bowl of ["left", "right"] as const) {
      const x = bowl === "left" ? 265 : 735;
      p.disk(x, 280, 190, 52, ivory, 15);
      p.disk(x, 280, 171, 3, "#cbad88", 67);
      p.disk(x, 280, 162, 3, "#ead5b4", 70);
      if (s.selected !== null)
        p.hit(
          "Place in " + bowl + " bowl",
          x,
          280,
          364,
          364,
          () => act({ type: "place", bowl }),
          74,
        );
    }
    s.bowls.forEach((b, id) => {
      const x = (b === "left" ? 265 : 735) + Math.cos((id * Math.PI) / 3) * 99,
        z = 280 + Math.sin((id * Math.PI) / 3) * 99;
      p.piece("ball" + id, x, z, s.selected === id ? 160 : 74, () =>
        p.ball(0, 0, 43, "#e8a442"),
      );
      if (s.selected === null || s.selected === id)
        p.hit(
          "Pick up ball " + (id + 1),
          x,
          z,
          90,
          90,
          () => act({ type: "select", id }),
          s.selected === id ? 200 : 120,
          (phase, a, b) => {
            if (phase !== "end") return;
            const bowl = a < 500 ? "left" : "right";
            if (Math.hypot(a - (bowl === "left" ? 265 : 735), b - 280) > 190) {
              act();
              return;
            }
            if (s.selected === id) act({ type: "place", bowl });
            else act({ type: "select", id }, { type: "place", bowl });
          },
          "ball" + id,
        );
    });
    p.message =
      s.selected === null
        ? "Pick up one ball at a time."
        : "Touch the other bowl.";
  },
  [2, 3, 4, 1, 5, 0].flatMap((id): transfer.TransferAction[][] => [
    [{ type: "select", id }],
    [{ type: "place", bowl: "right" }],
  ]),
);
export const shapes = lesson(
  { ...puzzle, checkWork: puzzleCheck },
  (p, s, act) => {
    p.box(500, 150, 944, 260, 25, wood);
    puzzle.shapes.forEach((shape, i) => {
      const x = 190 + 310 * i,
        home = s.seated.includes(shape);
      function form(color: string, h: number) {
        if (i === 0) p.disk(0, 0, 96, h, color);
        else if (i === 1) p.box(0, 0, 180, 180, h, color);
        else
          p.shape(
            0,
            0,
            [
              [0, -108],
              [115, 90],
              [-115, 90],
            ],
            h,
            color,
          );
      }
      p.piece("hole" + i, x, 150, 25, () => form("#946338", 2));
      p.piece(
        "shape" + i,
        x,
        home ? 150 : 420,
        s.selected === shape ? 65 : home ? 28 : 2,
        () => {
          form(shapeColors[shape], 24);
          p.disk(0, 0, 16, 30, wood, 24);
          p.ball(0, 0, 20, wood, 40);
        },
      );
      p.hit(
        home ? "Lift " + shape : "Try " + shape + " opening",
        x,
        150,
        230,
        220,
        () => act({ type: home ? "lift" : "fit", shape }),
        42,
      );
      if (!home)
        p.hit(
          "Select " + shape,
          x,
          420,
          234,
          225,
          () => act({ type: "select", shape }),
          40,
        );
    });
    p.message = s.attempted
      ? "Compare the edges of the piece and opening."
      : s.selected
        ? "Find an opening for the " + s.selected + "."
        : "Lift each shape and fit it back into the board.";
  },
  puzzle.shapes.flatMap((shape): puzzle.PuzzleAction[][] => [
    [{ type: "lift", shape }],
    [{ type: "select", shape }],
    [{ type: "fit", shape }],
  ]),
);
export const setting = lesson(
  place,
  (p, s, act) => {
    p.box(312, 280, 581, 493, 5, "#a0bfb7");
    p.box(811, 280, 342, 488, 12, wood);
    const selected = s.selected;
    for (const i of place.activeItems(s)) {
      const { x, y } = place.targets[i],
        name = place.items[i],
        w = [205, 53, 60, 98, 93][i],
        d = [205, 196, 196, 98, 181][i];
      if (s.outlines) {
        if (i === 0 || i === 3) p.disk(x, y, w / 2, 2, "#71958c", 5);
        else p.box(x, y, w, d, 2, "#71958c", 5);
      }
      if (selected !== null)
        p.hit("Place at " + name, x, y, w, d, () =>
          act({ type: "move", index: selected, x, y, settle: true }),
        );
    }
    for (const i of place.activeItems(s)) {
      const { x, y, angle } = s.poses[i];
      p.piece("item" + i, x, y, selected === i ? 45 : 14, () => {
        if (i === 0) {
          p.disk(0, 0, 101, 15, ivory);
          p.disk(0, 0, 82, 2, "#dfd5bc", 15);
          p.disk(0, 0, 77, 2, ivory, 17);
        } else if (i === 3) {
          p.disk(0, 0, 44, 72, "#77a4b5");
          p.disk(0, 0, 38, 2, "#416873", 72);
        } else if (i === 4) {
          p.box(0, 0, s.folded ? 78 : 152, 156, 9, "#f8e9da");
          p.box(27, 0, 5, 156, 2, red, 9);
        } else {
          p.box(0, 21, 17, 141, 10, "#aaa79f");
          if (i === 2) p.disk(0, -62, 26, 10, "#bbc3c2").scale.z = 1.35;
          else {
            p.box(0, -45, 39, 35, 10, "#bbc3c2");
            for (let j = -1; j < 2; j++)
              p.box(j * 16, -73, 7, 44, 10, "#bbc3c2");
          }
        }
      }).rotation.y = (-angle * Math.PI) / 180;
      const move = (x: number, y: number) =>
        act({ type: "move", index: i, x, y, settle: true });
      p.hit(
        "Select " + place.items[i],
        x,
        y,
        [200, 54, 60, 92, 102][i],
        [198, 180, 180, 87, 135][i],
        () => act({ type: "select", index: i }),
        30,
        (phase, a, b) => {
          if (phase === "end" && Math.hypot(a - x, b - y) > 18) move(a, b);
        },
        "item" + i,
      );
    }
    p.tool(s.folded ? "Unfold napkin" : "Fold napkin", () =>
      act({ type: "fold" }),
    );
    p.tool(s.setting === "snack" ? "Set for a meal" : "Set for a snack", () =>
      act({
        type: "setting",
        setting: s.setting === "snack" ? "meal" : "snack",
      }),
    );
    if (selected !== null) p.tool("Return item", () => act({ type: "return" }));
    p.message =
      "Drag each item to its place or select it and touch the outline.";
  },
  [
    [{ type: "select", index: 0 }],
    [{ type: "move", index: 0, x: 350, y: 285 }],
    [{ type: "fold" }],
  ],
);
