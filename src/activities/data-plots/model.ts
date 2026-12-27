// Simulated garden register. The field notebook is the independent source used
// to check Thursday's water entry.
export const register = [
  { day: "Monday", temperature: 18, water: 10 },
  { day: "Tuesday", temperature: 24, water: 16 },
  { day: "Wednesday", temperature: 20, water: 14 },
  { day: "Thursday", temperature: 28, water: 12 },
  { day: "Friday", temperature: 22, water: 12 },
  { day: "Saturday", temperature: 26, water: 20 },
] as const;
export const notebook = 24;
export const charts = ["Bars", "Line", "Scatter"] as const;
export type Chart = (typeof charts)[number];
type Day = (typeof register)[number]["day"];
export type Action = Day | Chart | "more" | "less" | "edit";
export type State = {
  chart: Chart;
  selected: Day;
  thursday: number;
  compared: Chart[];
};
export const example: Action[] = [
  "Thursday",
  "more",
  "more",
  "more",
  "Line",
  "Scatter",
];
export function initialState(): State {
  return {
    chart: "Bars",
    selected: "Monday",
    thursday: register[3].water,
    compared: [],
  };
}
export function records(s: State) {
  return register.map((r) =>
    r.day === "Thursday" ? { ...r, water: s.thursday } : r,
  );
}
export function reduce(s: State, action: Action): State {
  let next: State;
  switch (action) {
    case "Bars":
    case "Line":
    case "Scatter":
      next = { ...s, chart: action };
      break;
    case "more":
    case "less": {
      if (s.selected !== "Thursday") return s;
      const thursday = s.thursday + (action === "more" ? 4 : -4);
      if (thursday < 4 || thursday > 28) return s;
      next = { ...s, thursday, compared: [] };
      break;
    }
    default:
      next = { ...s, selected: action === "edit" ? "Thursday" : action };
  }
  // Count a comparison only while inspecting the corrected observation.
  if (
    next.thursday === notebook &&
    next.selected === "Thursday" &&
    !next.compared.includes(next.chart)
  )
    return { ...next, compared: [...next.compared, next.chart] };
  return next;
}
export const isComplete = (s: State) => s.compared.length === charts.length;

const questions = {
  Bars: "Compare the daily volumes. Which bar is tallest?",
  Line: "The temperature line stays the same. Where does it peak?",
  Scatter: "Each dot pairs temperature and water. Find Thursday at 28 °C.",
};
export function message(s: State, check = false) {
  if (isComplete(s))
    return "Comparison complete. Thursday was warmest at 28 °C and used the most water at 24 L.";
  if (s.selected !== "Thursday") {
    const r = records(s).find((row) => row.day === s.selected)!;
    const task =
      s.thursday === notebook
        ? "Select Thursday to compare its readings."
        : "Select Thursday to check its water against the notebook’s 24 L.";
    return `${r.day} · ${r.temperature} °C · ${r.water} L. ${task}`;
  }
  if (s.thursday !== notebook) {
    const delta = notebook - s.thursday;
    if (check)
      return `Thursday needs ${Math.abs(delta)} L ${delta > 0 ? "more" : "less"}. Use ${delta > 0 ? "+" : "−"}4 L to match the notebook.`;
    return `Thursday reads ${s.thursday} L. Adjust the water to match the notebook’s 24 L.`;
  }
  const missing = charts.filter((chart) => !s.compared.includes(chart));
  return check
    ? `Thursday matches the notebook. Keep it selected and open ${missing.join(" and ")}.`
    : `${questions[s.chart]} Next, open ${missing[0]}.`;
}
