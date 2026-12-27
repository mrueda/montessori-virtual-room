import { expectedSlots } from "../../src/activities/cards-counters/model";
import { shoot, type Trial } from "../../src/activities/community/botany";
import {
  apples,
  beds,
  coins,
  demoSteps,
  initialState,
  reduce,
} from "../../src/activities/community/model";
import { waterPoint } from "../../src/activities/land-water-forms/geometry";
import { letters } from "../../src/activities/movable-alphabet/model";
import * as sequence from "../../src/activities/ordered-sequence/model";
import { homes, targets } from "../../src/activities/table-setting/model";
import { continents } from "../../src/activities/world-puzzle-map/model";
import { isLab, type LabId } from "../../src/content/en/community";
import type { BenchStatus } from "./index";
import { plotCue } from "./plots";
import { cellCue } from "./cellModel";
import { studioCue } from "./studio";
import type { StudioId } from "../../src/activities/studio/model";
import { pianoCue } from "./piano";
import { labCue } from "./labs";

// Surface coordinates in millimetres. Each entry is one demonstration action,
// including the pickup and placement when a piece moves between two actions.
type Contact = [x: number, z: number, y: number];

function sequencePath(stair: boolean) {
  const rack = new Map<number, Contact>();
  let edge = 42;
  for (const size of sequence.initialState().loose) {
    const depth = stair ? size * 7 : 32;
    rack.set(size, [
      30 + (stair ? 207 : size * 21.5),
      edge + depth / 2,
      depth + 4,
    ]);
    edge += depth + (stair ? 13 : 18);
  }
  let mat = 42;
  return [...sequence.sequenceSizes]
    .reverse()
    .flatMap((size, index): Contact[] => {
      const pickup = rack.get(size)!;
      const z = stair ? mat + size * 3.5 : 52 + index * 50;
      mat += size * 7;
      return [pickup, [pickup[0] + 500, z, pickup[2]]];
    });
}

function cardPath() {
  const rack = [5, 3, 7, 9, 1, 6, 2, 8, 10, 4];
  const x = (column: number) => 68 + column * 96;
  const cards = rack.flatMap((_, column): Contact[] => [
    [x(rack.indexOf(column + 1)), 64, 20],
    [x(column), 191, 14],
  ]);
  const counters = [1, 2, 3].flatMap((value) =>
    expectedSlots(value).map((slot): Contact => [
      x(value - 1) + ((slot % 3) - 1) * 29,
      282 + Math.floor(slot / 3) * 59,
      10,
    ]),
  );
  return [...cards, ...counters];
}

function alphabetPath() {
  const compose: Contact[] = [],
    restore: Contact[] = [];
  [..."sun"].forEach((letter, index) => {
    const i = letters.indexOf(letter);
    const box: Contact = [56 + (i % 13) * 74, i < 13 ? 64 : 165, 22];
    const slot: Contact = [60 + 80 * index, 290, 6];
    compose.push(box, slot);
    restore.push(slot, box);
  });
  return [...compose, ...restore];
}

// Follow the new leaves after each observation. The lamp and pot cues start
// at the object before it moves.
function plantPath(id: Trial) {
  let state = initialState(id);
  return demoSteps(state).map((action): Contact => {
    const side = state.direction;
    state = reduce(state, action);
    if (action !== "day")
      return id === "gravity"
        ? [755, 430, 38]
        : [755 + 195 * side, side ? 180 : 59, 37];
    const [x, z] = shoot({ ...state, id }, false).at(-1)!;
    return [755 + x + (x < 0 ? -23 : 23), 382 + z - 12, 37];
  });
}

function marketPath(order: number) {
  return demoSteps({ ...initialState("market"), order }).map(
    (action): Contact => {
      const i = Number(action.split("-")[1]);
      if (action.startsWith("coin-"))
        return [106 + 157 * coins.indexOf(i), 407, 50];
      if (action.startsWith("apple-")) {
        const radius = 43 + (apples[i] - 125) * 0.09;
        return [
          238 + (i % 2 ? 98 : -98),
          121 + Math.floor(i / 2) * 150,
          33 + 2 * radius + 18,
        ];
      }
      // Keep the digital reading visible when pointing to the scale.
      return [871, 455, 48];
    },
  );
}

const rods = sequencePath(false);
const quarter = 112 / Math.SQRT2;
const [kx, kz] = continents[2].knob;
const mapKnob: Contact = [212 + kx * 0.72, 7 + kz * 0.72, 63];
const [wx, wz] = waterPoint(0, 0);
const paths: Record<
  Exclude<
    BenchStatus["id"],
    LabId | StudioId | "piano" | "cell-model" | "data-plots"
  >,
  Contact[]
> = {
  "red-rods": rods,
  "number-rods": rods,
  "broad-stair": sequencePath(true),
  transferring: [2, 3, 4, 1, 5, 0].flatMap((i): Contact[] => {
    const angle = (i * Math.PI) / 3;
    const dx = Math.cos(angle) * 99,
      z = 280 + Math.sin(angle) * 99;
    return [
      [265 + dx, z, 160],
      [735 + dx, z, 160],
    ];
  }),
  "shape-puzzle": [190, 500, 810].flatMap((x): Contact[] => [
    [x, 150, 108],
    [x, 420, 82],
    [x, 150, 108],
  ]),
  "table-setting": [
    [homes[0].x, homes[0].y, 33],
    [targets[0].x, targets[0].y, 64],
    [homes[4].x, homes[4].y, 23],
  ],
  "cards-counters": cardPath(),
  "stamp-game": [
    [296, 267, 16],
    [496, 267, 16],
    [496, 267, 16],
  ],
  checkerboard: [
    [287, 494, 16],
    [839, 391.5, 28],
    [848.5, 391.5, 28],
    [777, 363, 17],
    [183, 494, 16],
    [739, 396.25, 28],
    [748.5, 396.25, 28],
  ],
  "fraction-insets": [
    [356, 500, 11],
    [728 + quarter, 224 - quarter, 56],
    [728 + quarter, 224 + quarter, 56],
  ],
  "constructive-triangles": [
    [490, 110, 20],
    [490, 110, 46],
    [230, 180, 20],
  ],
  "movable-alphabet": alphabetPath(),
  "metal-insets": [
    ...Array.from({ length: 7 }, (_, i): Contact => {
      const angle = (i * Math.PI) / 3;
      return [336 + 130 * Math.cos(angle), 280 + 130 * Math.sin(angle), 19];
    }),
    [466, 280, 7],
  ],
  "world-puzzle-map": [mapKnob, mapKnob],
  "land-water-forms": [
    [936, 326, 65],
    [234, 154, 132],
    [234 + 183 * wx, 277 + 183 * wz, 41],
    [936, 326, 65],
  ],
  "science-lab": [
    [292, 36, 282],
    [292, 309, 274],
    [470, 309, 145],
  ],
  light: plantPath("light"),
  gravity: plantPath("gravity"),
  rainwater: [
    [320, 355, 58],
    [207, 122, 33],
    ...beds.flatMap((capacity, i) =>
      Array.from({ length: capacity / 10 }, (_, n): Contact => [
        714 - capacity * 5 + 50 + n * 100,
        138 + i * 274 - 26,
        76,
      ]),
    ),
  ],
  market: marketPath(500),
};
const secondOrder = marketPath(600);

export function benchCue(
  id: BenchStatus["id"],
  step: number,
  order?: number,
): Contact {
  if (id === "field-notes" || id === "spreadsheet") return studioCue(id, step);
  if (id === "data-plots") return plotCue(step);
  if (id === "cell-model") return cellCue(step);
  if (id === "piano") return pianoCue(step);
  if (isLab(id)) return labCue(id, step);
  const path = id === "market" && order === 600 ? secondOrder : paths[id];
  return path[Math.max(0, Math.min(path.length - 1, Math.floor(step)))];
}
