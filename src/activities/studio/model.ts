import { observations, proportion, samples } from "../soil-study/model";

export type StudioId = "field-notes" | "spreadsheet";
type Bed = 0 | 1;
type Slot = 0 | 1 | 2 | 3 | 4 | 5;
const slots: Slot[] = [0, 1, 2, 3, 4, 5];
export const percentages = [10, 20, 30, 40, 50, 60] as const;
export type Notebook = {
  id: "field-notes";
  selected: Slot;
  entries: (number | null)[];
  sandier?: Bed;
};

// Each column is a bed. The units are layer thicknesses, not cumulative readings.
export const fields = slots.map((slot) => {
  const bed = slot < 3 ? 0 : 1;
  const layer = slot % 3;
  return {
    slot,
    bed,
    layer,
    title: samples[bed].name + " " + observations[layer].particle.toLowerCase(),
    depth: samples[bed].layers[layer],
    fraction: proportion(bed, layer),
  };
});

export const firstDifference = (s: Notebook) =>
  fields.find((field) => s.entries[field.slot] !== field.fraction);
const sandier: Bed = proportion(0, 0) > proportion(1, 0) ? 0 : 1;

export type Input = "B" | "C" | "D" | "E";
export type Operator = "*" | "-";
export type Formula = [Input, Operator, Input];
export type Sheet = {
  id: "spreadsheet";
  editing: "sales" | "net";
  first?: Input;
  op?: Operator;
  sales?: Formula;
  net?: Formula;
  filled: boolean;
  pears: number;
};
export type State = Notebook | Sheet;
export type Action =
  | `field-${Slot}`
  | `choose-${(typeof percentages)[number]}`
  | `bed-${Bed}`
  | Input
  | Operator
  | "clear"
  | "fill"
  | "more"
  | "less";

export function initialState(id: StudioId): State {
  return id === "field-notes"
    ? { id, selected: 0, entries: slots.map(() => null) }
    : { id, editing: "sales", filled: false, pears: 7 };
}
export const examples: Record<StudioId, Action[]> = {
  "field-notes": [
    "choose-60",
    "choose-30",
    "choose-10",
    "choose-30",
    "choose-40",
    "choose-30",
    "bed-0",
  ],
  spreadsheet: ["B", "*", "C", "E", "-", "D", "fill", "more", "more"],
};

// Cell references are deliberately limited to this sheet. Values are recomputed
// from the selected row even after the formulas have been copied to row 3.
export const produce = [
  { fruit: "Apples", kg: 8, price: 4.5, cost: 12 },
  { fruit: "Pears", kg: 7, price: 4, cost: 9 },
] as const;
export const euros = (value: number) => "€" + value.toFixed(2);
export function values(s: Sheet, row: number) {
  const data = produce[row];
  const cells: Record<Input | "F", number | undefined> = {
    B: row ? s.pears : data.kg,
    C: data.price,
    D: data.cost,
    E: undefined,
    F: undefined,
  };
  function evaluate([left, op, right]: Formula) {
    const a = cells[left],
      b = cells[right];
    if (a === undefined || b === undefined) return;
    return op === "*" ? a * b : a - b;
  }
  if (!row || s.filled) {
    if (s.sales) cells.E = evaluate(s.sales);
    if (s.net) cells.F = evaluate(s.net);
  }
  return cells;
}
const correctSales = (s: Sheet) =>
  ["B*C", "C*B"].includes(s.sales?.join("") ?? "");
const correctNet = (s: Sheet) => s.net?.join("") === "E-D";
export const canFill = (s: Sheet) =>
  correctSales(s) && correctNet(s) && !s.first;
function leads(s: Sheet) {
  return s.filled && (values(s, 1).F ?? 0) > (values(s, 0).F ?? 0);
}
export function isComplete(s: State) {
  return s.id === "field-notes"
    ? !firstDifference(s) && s.sandier === sandier
    : leads(s) && !leads({ ...s, pears: s.pears - 1 });
}

function record(s: Notebook, action: Action): Notebook {
  const n = Number(action.split("-")[1]);
  if (action.startsWith("field-")) return { ...s, selected: fields[n].slot };
  if (action.startsWith("bed-") && !firstDifference(s))
    return { ...s, sandier: n as Bed };
  if (!action.startsWith("choose-")) return s;
  const entries = s.entries.map((value, i) => (i === s.selected ? n : value));
  const next = fields.find(({ slot }) => entries[slot] === null);
  const edited = { ...s, entries, sandier: undefined };
  return {
    ...edited,
    selected: (next ?? firstDifference(edited))?.slot ?? s.selected,
  };
}

function calculate(s: Sheet, action: Action): Sheet {
  if (action === "more" || action === "less") {
    if (!s.filled) return s;
    return {
      ...s,
      pears: Math.min(20, Math.max(1, s.pears + (action === "more" ? 1 : -1))),
    };
  }
  if (action === "fill") return canFill(s) ? { ...s, filled: true } : s;
  if (action === "clear") {
    return {
      ...s,
      sales: s.editing === "sales" ? undefined : s.sales,
      net: undefined,
      first: undefined,
      op: undefined,
      filled: false,
    };
  }
  if (canFill(s)) return s;
  if (action === "*" || action === "-")
    return s.first ? { ...s, op: action } : s;
  if (action !== "B" && action !== "C" && action !== "D" && action !== "E")
    return s;
  if (action === "E" && s.editing === "sales") return s;
  if (!s.first || !s.op) return { ...s, [s.editing]: undefined, first: action };
  const next: Sheet = {
    ...s,
    [s.editing]: [s.first, s.op, action],
    first: undefined,
    op: undefined,
  };
  return correctSales(next) ? { ...next, editing: "net" } : next;
}
export function reduce(s: State, action: Action): State {
  return s.id === "field-notes" ? record(s, action) : calculate(s, action);
}
export function expression(s: Sheet) {
  const row = s.filled ? 3 : 2;
  const ref = (key?: Input) => (key ? key + row : "");
  const [left, op, right] = s[s.editing] ?? [s.first, s.op, undefined];
  return "=" + ref(left) + (op ?? "") + ref(right);
}
export function message(s: State, check = false): string {
  if (s.id === "field-notes") {
    const diff = firstDifference(s);
    if (!diff) {
      if (isComplete(s))
        return "Notebook complete. Sand makes up 60% of the orchard sample and 30% of the kitchen garden sample.";
      if (check || s.sandier !== undefined)
        return "Compare the sand row. Which is greater, 60% or 30%? Choose the bed below it.";
      return "Both samples total 100%. Choose the bed with the larger share of sand.";
    }
    const field = fields[s.selected];
    const focus =
      check && s.entries.every((entry) => entry !== null) ? diff : field;
    if (check)
      return `${focus.title} · ${focus.depth} ÷ 50 × 100 = ${focus.fraction}%. Tap the box to change it.`;
    if (s.entries.every((entry) => entry !== null))
      return `Revisit ${diff.title}. Its layer measures ${diff.depth} mm out of 50 mm. Edit any box.`;
    return `${field.title} · ${field.depth} mm of 50 mm. Choose a percentage below to record it.`;
  }
  if (s.filled) {
    const amounts = `Apples ${euros(values(s, 0).F!)} · Pears ${euros(values(s, 1).F!)}.`;
    if (isComplete(s))
      return `${amounts} At ${s.pears} kg, pears first earn more after costs.`;
    if (leads(s))
      return `${amounts} Can you sell fewer pears and still earn more than apples?`;
    return (
      amounts +
      (check
        ? " Add a kilogram of pears and watch F3 recalculate."
        : " Find the fewest whole kg of pears that earn more after costs.")
    );
  }
  if (canFill(s))
    return check
      ? "Use Fill down to copy E2 and F2 into row 3."
      : "The apple formulas balance. Fill down to calculate the pear row.";
  const sales = s.editing === "sales",
    goal = sales ? "E2 sales" : "F2 net";
  if (check)
    return sales
      ? "For E2 multiply B2 by C2. Tap B2, ×, then C2."
      : "For F2 subtract the cost from sales. Tap E2, −, then D2.";
  if (s[s.editing])
    return `${goal} · ${expression(s)}. Check the relationship between the columns. Choose a cell to try again.`;
  if (s.first)
    return `${goal} · ${expression(s)}. ${s.op ? "Choose the second cell." : "Choose an operation."}`;
  return sales
    ? "Calculate apple sales in E2. Tap the kg cell, an operation and the price per kg."
    : "Calculate net income in F2. Subtract the cost from apple sales.";
}
