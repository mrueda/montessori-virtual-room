import type { ProjectId } from "../../content/en/community";
import { demoSpot, targets } from "./board";
import {
  examples,
  initialState,
  reduce,
  isComplete,
  message,
  type State,
  type Action,
  type StudioId,
} from "./model";
import { paint } from "./paint";

// Both studio views use the same 1000 × 560 canvas and hit regions.
export type StudioSpot<A extends string> = {
  action: A;
  label: string;
  description?: string;
  pressed?: boolean;
  disabled?: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
};
export type StudioActivity<S, A extends string> = {
  id: ProjectId;
  initialState: () => S;
  reduce: (state: S, action: A) => S;
  message: (state: S, check?: boolean) => string;
  isComplete: (state: S) => boolean;
  example: A[];
  demoSpot: (index: number) => { x: number; y: number };
  paint: (c: CanvasRenderingContext2D, s: S) => void;
  targets: (state: S) => StudioSpot<A>[];
};

export function studioActivity(id: StudioId): StudioActivity<State, Action> {
  return {
    id,
    initialState: () => initialState(id),
    reduce,
    message,
    isComplete,
    example: examples[id],
    demoSpot: (step) => demoSpot(id, step),
    paint,
    targets,
  };
}
