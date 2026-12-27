import { activity } from "../../src/activities/data-plots/activity";
import { activityCue, studioBench } from "./studio";

export const plots = studioBench(activity);
export function plotCue(step: number): [number, number, number] {
  return activityCue(activity, step);
}
