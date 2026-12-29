import { directBench } from "./directBench";
import { plots } from "./plots";
import { cellModel } from "./cellModel";
import { fieldNotes, spreadsheet } from "./studio";
import { piano } from "./piano";
import { light, gravity, market, rainwater } from "./community";
import { anatomyLab, plantCell } from "./labs";
import { isProject } from "../../src/content/en/community";
import * as T from "three";
import { activityContent } from "../../src/content/en/activities";
import { Surface, type Tool } from "./surface";
import {
  rods,
  numberRods,
  stair,
  setting,
  transferring,
  shapes,
} from "./practical";
import { stampGame, checkerboard, cards, fractionInsets } from "./maths";
import { alphabet, constructive, insets } from "./arts";
import { water, world } from "./geography";
import { soil } from "./soil";
export const lessons = {
  "red-rods": rods,
  "broad-stair": stair,
  "number-rods": numberRods,
  "shape-puzzle": shapes,
  transferring,
  "table-setting": setting,
  "cards-counters": cards,
  "stamp-game": stampGame,
  checkerboard,
  "fraction-insets": fractionInsets,
  "constructive-triangles": constructive,
  "metal-insets": insets,
  "movable-alphabet": alphabet,
  "land-water-forms": water,
  "world-puzzle-map": world,
  "science-lab": soil,
  "anatomy-lab": anatomyLab,
  "plant-cell": plantCell,
  "cell-model": cellModel,
  "data-plots": plots,
  "field-notes": fieldNotes,
  spreadsheet,
  piano,
  light,
  gravity,
  market,
  rainwater,
};
type Id = keyof typeof lessons;
export type BenchStatus = {
  id: Id;
  complete: boolean;
  message: string;
  tools: Tool[];
  answer: Surface["answer"];
  demo: boolean;
  checking: boolean;
  lab: Surface["lab"];
};
export function createBench(
  scene: T.Scene,
  host: HTMLElement,
  center: T.Vector3,
  reduced: MediaQueryList,
  redraw: () => void,
  notify: (status: BenchStatus | null) => void,
) {
  const surface = new Surface(host, reduced, redraw);
  let wake = 0;
  surface.root.position.copy(center).sub(new T.Vector3(0.5, -0.014, 0.28));
  scene.add(surface.root);
  let active: (ReturnType<typeof rods> & { dispose?: () => void }) | undefined,
    id: Id,
    checking = false,
    dirty = false,
    playing = false;
  function refresh() {
    if (!active) return;
    surface.demonstrating = !!active.motion?.step;
    surface.start();
    const { check, demo, complete } = active.render(checking);
    surface.finish();
    playing = demo;
    dirty = true;
    const message = isProject(id)
      ? checking && !complete
        ? check
        : surface.message
      : demo
        ? "Watch the movement. Your work will return."
        : complete && id !== "science-lab"
          ? activityContent[id].completion
          : checking
            ? check
            : surface.message;
    notify({
      id,
      complete,
      demo,
      message,
      checking,
      tools: surface.tools,
      answer: surface.answer,
      lab: surface.lab,
    });
  }
  const update = () => {
    checking = false;
    refresh();
  };
  return {
    enter(key: string, variant?: number) {
      if (!Object.hasOwn(lessons, key))
        throw new Error("Missing worktable lesson " + key);
      active?.dispose?.();
      id = key as Id;
      checking = false;
      const material = id === "science-lab" || isProject(id) ? undefined : id;
      active = lessons[id](surface, update, variant, material);
      update();
    },
    leave() {
      clearTimeout(wake);
      active?.dispose?.();
      active = undefined;
      surface.dispose();
      notify(null);
    },
    demonstration(t: number) {
      return active?.motion
        ? directBench(surface, id, active.motion, t, reduced.matches)
        : undefined;
    },
    demo: () => active?.demo(),
    reset: () => active?.reset(),
    check() {
      checking = !checking;
      refresh();
    },
    draw(
      t: number,
      camera: T.PerspectiveCamera,
      w: number,
      h: number,
      paused: boolean,
      flying: boolean,
    ) {
      if (!active) return false;
      clearTimeout(wake);
      if (!paused) active.tick(t);
      if (playing && !paused)
        wake = window.setTimeout(
          redraw,
          Math.max(1, active.nextStep - performance.now()),
        );
      if (!dirty && !playing) return false;
      const moving = surface.draw(t, camera, w, h, flying || playing);
      dirty = moving || flying;
      return moving || (playing && !paused && !reduced.matches);
    },
    resize() {
      dirty = true;
    },
    dispose() {
      active?.dispose?.();
      active = undefined;
      surface.dispose();
      clearTimeout(wake);
      scene.remove(surface.root);
    },
  };
}
