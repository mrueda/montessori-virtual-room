import { lesson } from "./lesson";
import {
  studioActivity,
  type StudioActivity,
} from "../../src/activities/studio/activity";
import type { StudioId } from "../../src/activities/studio/model";

const top = 18;
export function studioCue(
  id: StudioId,
  step: number,
): [number, number, number] {
  return activityCue(studioActivity(id), step);
}
export function activityCue<S, A extends string>(
  activity: StudioActivity<S, A>,
  step: number,
): [number, number, number] {
  const { x, y } = activity.demoSpot(step);
  return [x, y, top];
}
export function studioBench<S, A extends string>(
  activity: StudioActivity<S, A>,
) {
  const {
    id,
    initialState,
    reduce,
    isComplete,
    message,
    paint,
    targets,
    example,
  } = activity;
  return lesson<S, A>(
    {
      initialState,
      reduce,
      isComplete,
      checkWork: (s) => message(s, true),
    },
    (p, s, act) => {
      p.message = message(s);
      const notebook = id === "field-notes";
      p.box(500, 280, 1007, 567, 13, notebook ? "#794e38" : "#374a43");
      p.box(500, 280, 1000, 560, 4, notebook ? "#dfc392" : "#183a34", 13);
      p.print(id, 500, 280, 1000, 560, top, (c) => paint(c, s), true);
      for (const {
        action,
        label,
        description,
        pressed,
        disabled,
        x,
        y,
        w,
        h,
      } of targets(s)) {
        const button = p.hit(label, x, y, w, h, () => act(action), top);
        if (description) button.setAttribute("aria-description", description);
        else button.removeAttribute("aria-description");
        if (pressed !== undefined) {
          // The texture already paints the selection, keep its overlay clear.
          button.style.background = "transparent";
          button.setAttribute("aria-pressed", String(pressed));
        }
        button.disabled = !!disabled;
      }
    },
    example.map((a) => [a]),
  );
}
export const fieldNotes = studioBench(studioActivity("field-notes"));
export const spreadsheet = studioBench(studioActivity("spreadsheet"));
