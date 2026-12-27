import { MathUtils as M, Vector3 } from "three";
import type { Touch } from "../people/workHand";
import type { Surface } from "./surface";
import { benchCue } from "./cues";
import type { BenchStatus } from "./index";

type Motion = {
  step: number;
  count: number;
  start: number;
  end: number;
  pianoCue?: (step: number) => [number, number, number];
};

// While carrying, the hand uses the very same moving group as the work.
// Between actions it lifts, travels and settles over the next contact.
export function directBench(
  surface: Surface,
  id: BenchStatus["id"],
  motion: Motion,
  time: number,
  reduced: boolean,
): Touch | undefined {
  const { step, count, start, end } = motion;
  const age = time - start;
  const next = step < count;
  const carried = surface.carried;
  const cue = (i: number) => {
    const [x, z, y] = motion.pianoCue?.(i) ?? benchCue(id, i, surface.order);
    return new Vector3(x, y + 3, z);
  };
  const at = cue(Math.max(0, step - 1));
  const destination = cue(step);
  const trace = id === "metal-insets" && step >= 1 && step <= 6;
  let kind: Touch["kind"] = "point";
  let grip = 1;
  if (trace && !reduced) {
    const theta =
      ((step - 1 + M.smoothstep(age, 100, end - start - 50)) * Math.PI) / 3;
    at.set(336 + 130 * Math.cos(theta), 22, 280 + 130 * Math.sin(theta));
  } else {
    if (carried) {
      const { object, key } = carried;
      at.copy(object.position);
      let h = 14;
      if (key.startsWith("fruit")) {
        h = 63;
        kind = "hold";
      } else if (key.startsWith("ball")) {
        h = 52;
        kind = "hold";
      } else if (key.startsWith("map")) {
        h = 29;
        kind = "pinch";
      } else if (id === "shape-puzzle") {
        h = 60;
        kind = "pinch";
      } else if (key === "jug") {
        h = 68;
        kind = "hold";
      } else if (key.startsWith("rod")) {
        h = Math.max(15, cue(step - 1).y - 7);
        kind = "hold";
      } else if (key.startsWith("lamp")) {
        h = 55;
      } else if (key === "jar") {
        h = 113;
        kind = "hold";
      }
      at.y += h;
    }
    const progress = reduced
      ? 0
      : id === "piano"
        ? M.smoothstep(age, 100, end - start - (next ? 15 : 260))
        : M.smoothstep(
            age,
            carried ? 760 : 340,
            end - start - (next ? 100 : 520),
          );
    // The example can span two actions while the same object stays lifted.
    const holding =
      next &&
      !!carried &&
      ((/^(rod|ball|card)/.test(carried.key) && step % 2 === 1) ||
        id === "world-puzzle-map" ||
        (id === "shape-puzzle" && step % 3 === 2) ||
        (id === "land-water-forms" && step < 4));
    if (!holding) {
      if (!next) destination.copy(at).add(new Vector3(205, 150, 580));
      if (!next && progress >= 1) return;
      at.lerp(destination, progress);
      at.y += Math.sin(Math.PI * progress) * (id === "piano" && next ? 36 : 91);
      grip =
        1 - M.smoothstep(progress, 0, 0.27) + M.smoothstep(progress, 0.74, 1);
      if (progress > 0.5) kind = "point";
    }
    if (!step && !reduced) at.y += 55 * (1 - M.smoothstep(age, 0, 790));
  }
  const yaw = M.clamp((500 - at.x) * 0.0007, -0.36, 0.32);
  return {
    at: at.multiplyScalar(0.001).add(surface.root.position),
    kind,
    grip,
    yaw,
  };
}
