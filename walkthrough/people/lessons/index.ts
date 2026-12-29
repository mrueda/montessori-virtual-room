import type { materialLessons } from "../../../src/content/en/materialLessons";
import type { pinkTower } from "../pinkTower";
import { alphabet, metalInsets } from "./language";
import { checkerboard, counters, stampGame, triangles } from "./maths";
import { pouring, landWater } from "./pouring";
import { dressing, setting, transferring } from "./practical";
import { broadStair, numberRods, redRods } from "./rods";

export const additionalLessons = {
  transferring,
  "table-setting": setting,
  "dressing-frame": dressing,
  pouring,
  "land-water-forms": landWater,
  "red-rods": redRods,
  "broad-stair": broadStair,
  "number-rods": numberRods,
  "movable-alphabet": alphabet,
  "metal-insets": metalInsets,
  "cards-counters": counters,
  "stamp-game": stampGame,
  checkerboard,
  "constructive-triangles": triangles,
} satisfies Record<keyof typeof materialLessons, typeof pinkTower>;
