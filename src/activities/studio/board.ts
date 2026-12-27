import { samples } from "../soil-study/model";
import {
  canFill,
  examples,
  fields,
  firstDifference,
  initialState,
  percentages,
  produce,
  reduce,
  values,
  type Action,
  type Input,
  type Notebook,
  type Sheet,
  type State,
  type StudioId,
} from "./model";

export type Spot = {
  action: Action;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  description?: string;
};

export const fieldY = (layer: number) => 329 - 96 * layer;
export const keyX = (key: number) => 90 + key * 162 + (key > 2 ? 10 : 0);
function notebook(s: Notebook): Spot[] {
  if (!firstDifference(s))
    return samples.map(({ name }, i) => ({
      action: i === 0 ? "bed-0" : "bed-1",
      label: name,
      x: 250 + i * 500,
      y: 493,
      w: 415,
      h: 101,
      description: `Select ${name} with ${s.entries[i * 3]} percent sand.`,
    }));
  const cells: Spot[] = fields.map(({ slot, depth, title, bed, layer }) => ({
    action: `field-${slot}`,
    label: title,
    description: `${depth} of 50 mm. ${s.entries[slot] === null ? "Blank" : s.entries[slot] + "%"}. ${s.selected === slot ? "Selected." : ""}`,
    x: 390 + 500 * bed,
    y: fieldY(layer),
    w: 159,
    h: 94,
  }));
  percentages.forEach((value, i) =>
    cells.push({
      action: `choose-${value}`,
      label: value + "%",
      x: keyX(i),
      y: 492,
      w: 144,
      h: 104,
    }),
  );
  return cells;
}

export const colX = (index: number) => 166 + index * 148;
export const rowY = (row: number) => 235 + row * 101;
export const columns = ["Crop", "kg", "€/kg", "Cost", "Sales", "Net"];
const inputs: Input[] = ["B", "C", "D", "E"];
function spreadsheet(s: Sheet): Spot[] {
  const row = values(s, 0);
  const result: Spot[] = [];
  if (s.filled) {
    result.push(
      {
        action: "less",
        label: "Remove 1 kg of pears",
        x: 128,
        y: 478,
        w: 202,
        h: 116,
      },
      {
        action: "more",
        label: "Add 1 kg of pears",
        x: 361,
        y: 478,
        w: 202,
        h: 116,
      },
    );
    return result;
  }
  if (!canFill(s)) {
    inputs.forEach((action, i) => {
      if (action === "E" && s.editing === "sales") return;
      result.push({
        action,
        label: action + "2",
        x: colX(i + 1),
        y: rowY(0),
        w: 148,
        h: 101,
        description: `${produce[0].fruit}, ${columns[i + 1]}, ${row[action]}.`,
      });
    });
    result.push(
      { action: "*", label: "Multiply", x: 128, y: 478, w: 202, h: 114 },
      { action: "-", label: "Subtract", x: 349, y: 478, w: 202, h: 114 },
    );
  } else {
    result.push({
      action: "fill",
      label: "Fill down",
      x: 767,
      y: 478,
      w: 422,
      h: 114,
    });
  }
  result.push({
    action: "clear",
    label: "Clear formula",
    x: canFill(s) ? 244 : 731,
    y: 478,
    w: canFill(s) ? 425 : 466,
    h: 114,
  });
  return result;
}

export function targets(state: State) {
  return state.id === "field-notes" ? notebook(state) : spreadsheet(state);
}
// Resolve demonstration contacts against the state before each step. This also
// keeps projected hand positions correct when controls change with the task.
export function demoSpot(id: StudioId, index: number) {
  const actions = examples[id];
  const step = Math.max(0, Math.min(index, actions.length - 1));
  const state = actions.slice(0, step).reduce(reduce, initialState(id));
  return targets(state).find((target) => target.action === actions[step])!;
}
