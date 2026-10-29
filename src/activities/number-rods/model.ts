import {
  initialState as sequenceInitial,
  reduce as sequenceReduce,
  isComplete as sequenceComplete,
} from "../ordered-sequence/model";
import { numberRodFeedback as feedback } from "../../content/en/number-rods";
import type {
  OrderedSequenceState,
  OrderedSequenceAction,
  SequenceSize,
} from "../ordered-sequence/model";
export interface NumberRodsState extends OrderedSequenceState {
  countingRod: SequenceSize;
  touches: number[];
  named: boolean;
}
export type NumberRodsAction =
  | OrderedSequenceAction
  | { type: "count-rod"; size: SequenceSize }
  | { type: "touch-section"; index: number }
  | { type: "undo-touch" }
  | { type: "repeat-count" }
  | { type: "show-name" };
export const initialState = (): NumberRodsState => ({
  ...sequenceInitial(),
  countingRod: 1,
  touches: [],
  named: false,
});
export function reduce(
  state: NumberRodsState,
  action: NumberRodsAction,
): NumberRodsState {
  switch (action.type) {
    case "count-rod":
      return Number.isInteger(action.size) &&
        action.size >= 1 &&
        action.size <= 10
        ? { ...state, countingRod: action.size, touches: [], named: false }
        : state;
    case "touch-section":
      return Number.isInteger(action.index) &&
        action.index >= 0 &&
        action.index < state.countingRod &&
        state.touches.length < 40
        ? { ...state, touches: [...state.touches, action.index] }
        : state;
    case "undo-touch":
      return { ...state, touches: state.touches.slice(0, -1) };
    case "repeat-count":
      return { ...state, touches: [], named: false };
    case "show-name":
      return { ...state, named: true };
    default:
      return { ...state, ...sequenceReduce(state, action) };
  }
}
export const isComplete = sequenceComplete;
export function quantityObservation(state: NumberRodsState) {
  if (state.touches.length === 0) return feedback.countStart;
  if (state.touches.some((section, i) => section !== i))
    return feedback.countCompare;
  return state.touches.length === state.countingRod
    ? feedback.countComplete
    : feedback.countContinue;
}
export function checkWork(state: NumberRodsState) {
  const order =
    state.placed.length === 0
      ? feedback.orderStart
      : state.placed.some((size, index) => size !== 10 - index)
        ? feedback.orderCompare
        : sequenceComplete(state)
          ? feedback.orderComplete
          : feedback.orderContinue;
  return state.touches.length
    ? `${quantityObservation(state)} ${order}`
    : `${order} ${quantityObservation(state)}`;
}
