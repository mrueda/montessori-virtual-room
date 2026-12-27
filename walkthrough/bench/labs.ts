import { lesson } from "./lesson";
import type { LabId } from "../../src/content/en/community";
import {
  demoSpot,
  describe,
  targets,
} from "../../src/activities/community/labs/board";
import {
  demoSteps,
  initialState,
  reduce,
  isComplete,
  message,
  type State,
  type Action,
} from "../../src/activities/community/labs/model";
import { paintLab } from "../../src/activities/community/labs/paint";

const faceHeight = 16;
export function labCue(id: LabId, step: number): [number, number, number] {
  const { x, y } = demoSpot(id, step);
  return [x, y, faceHeight];
}

function lab(id: LabId) {
  return lesson<State, Action>(
    {
      initialState: () => initialState(id),
      reduce,
      isComplete,
      checkWork: (s) => message(s, true),
    },
    (p, s, act) => {
      p.message = message(s);
      p.box(500, 280, 1009, 569, 12, "#896448");
      p.box(500, 280, 1004, 564, 3, "#f7edd1", 12);
      p.print(id, 500, 280, 1000, 560, faceHeight, (c) => paintLab(c, s), true);
      for (const { action, label, x, y, width, height } of targets(s)) {
        const button = p.hit(
          label,
          x,
          y,
          width,
          height,
          () => act(action),
          faceHeight,
        );
        const description = describe(s, action);
        if (description) button.setAttribute("aria-description", description);
        else button.removeAttribute("aria-description");
      }
    },
    demoSteps[id].map((a) => [a]),
  );
}
export const anatomyLab = lab("anatomy-lab"),
  plantCell = lab("plant-cell");
