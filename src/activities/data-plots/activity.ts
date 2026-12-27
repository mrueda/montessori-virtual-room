import type { StudioActivity } from "../studio/activity";
import { demoSpot, paint, targets } from "./chart";
import {
  example,
  initialState,
  reduce,
  isComplete,
  message,
  type Action,
  type State,
} from "./model";

export const activity: StudioActivity<State, Action> = {
  id: "data-plots",
  initialState,
  reduce,
  isComplete,
  message,
  example,
  demoSpot,
  paint,
  targets,
};
