import { observation, type Direction } from "./botany";
import type { ProjectId } from "../../content/en/community";

export const apples = [180, 125, 210, 145, 195, 225];
export const coins = [200, 100, 50, 20, 10, 5];
export const money = (cents: number) => "€" + (cents / 100).toFixed(2);
export const beds = [30, 50];
export const tanks = [60, 40];
export const harvest = 10 * 10 * 0.8;
export function initialState(id: ProjectId) {
  return {
    id,
    direction: 0 as Direction,
    days: [] as Direction[],
    connected: false,
    rained: false,
    delivered: [0, 0],
    tare: 0,
    picked: [] as number[],
    sale: false,
    change: [] as number[],
    order: 500,
  };
}
export type State = ReturnType<typeof initialState>;
export function reading(s: State) {
  const gross = 120 + s.picked.reduce((n, i) => n + apples[i], 0);
  const captured = s.rained
    ? Math.min(harvest, tanks[0] + (s.connected ? tanks[1] : 0))
    : 0;
  const left = captured - s.delivered[0] - s.delivered[1];
  const price = Math.round((s.order * 450) / 1000);
  const returned = s.change.reduce((a, b) => a + b, 0);
  return {
    gross,
    net: gross - s.tare,
    price,
    returned,
    balance: 500 - price - returned,
    left,
    levels: [Math.min(left, tanks[0]), Math.max(0, left - tanks[0])],
    lost: s.rained ? harvest - captured : 0,
  };
}
export function isComplete(s: State) {
  if (s.id === "light" || s.id === "gravity") return s.days.length === 4;
  return s.id === "market"
    ? s.sale && reading(s).balance === 0
    : beds.every((b, i) => s.delivered[i] === b);
}
export function message(s: State, check = false) {
  const r = reading(s);
  if (s.id === "light" || s.id === "gravity")
    return observation({ ...s, id: s.id }, check);
  if (s.id === "market") {
    if (isComplete(s))
      return `Sale recorded · ${s.order} g for ${money(r.price)}. Change returned ${money(r.returned)}.`;
    if (s.sale)
      return (
        `Paid €5 · Total ${money(r.price)} · Change counted ${money(r.returned)}. ` +
        (r.balance < 0
          ? "Too much. Take back a coin."
          : check
            ? `Still due ${money(r.balance)}.`
            : "Choose coins.")
      );
    if (s.tare !== 120)
      return s.picked.length
        ? "Remove the apples before zeroing the bowl."
        : "Zero the scale with the empty bowl on it.";
    const diff = s.order - r.net;
    return (
      `Order ${s.order} g · Scale ${r.net} g. ` +
      (!diff
        ? "Ready to price at €4.50/kg."
        : check
          ? `${Math.abs(diff)} g ${diff > 0 ? "short" : "over"}. Tap an apple to move it.`
          : "Tap apples to add or remove them.")
    );
  }
  if (isComplete(s))
    return "80 L collected and used. Both beds received 10 L/m².";
  if (!s.rained)
    return (
      `10 mm × 10 m² · 80% reaches storage. Capacity ${s.connected ? 100 : 60} L. ` +
      (check ? "Plan for 80 L." : "")
    );
  if (r.lost)
    return `${r.lost} L overflowed. Try the same shower with more storage.`;
  return (
    `${r.left} L left · A ${s.delivered[0]}/30 L · B ${s.delivered[1]}/50 L. ` +
    (s.delivered.some((n, i) => n > beds[i])
      ? "One bed received too much. Retry irrigation."
      : check
        ? "Each tap sends 10 L to a bed."
        : "Tap a bed to send 10 L.")
  );
}
export type Action =
  | "left"
  | "right"
  | "day"
  | "reset"
  | "connect"
  | "rain"
  | "retry"
  | "tare"
  | "price"
  | "undo"
  | "another"
  | `bed-${number}`
  | `apple-${number}`
  | `coin-${number}`;
export function reduce(s: State, a: Action): State {
  const r = reading(s);
  if (a === "reset") return initialState(s.id);
  const i = Number(a.split("-")[1]);
  if (s.id === "light" || s.id === "gravity") {
    if (isComplete(s)) return s;
    if (a === "day" && s.direction)
      return { ...s, days: [...s.days, s.direction] };
    if ((a === "left" || a === "right") && (s.id === "light" || !s.days.length))
      return { ...s, direction: a === "left" ? -1 : 1 };
    return s;
  }
  if (s.id === "rainwater") {
    if (a === "connect" && !s.rained) return { ...s, connected: !s.connected };
    if (a === "rain" && !s.rained) return { ...s, rained: true };
    if (a === "retry")
      return {
        ...initialState(s.id),
        connected: s.connected,
        rained: s.connected && s.rained,
      };
    if (a.startsWith("bed-") && beds[i] && r.left >= 10 && !r.lost)
      return {
        ...s,
        delivered: s.delivered.map((n, j) => (i === j ? n + 10 : n)),
      };
  } else if (!s.sale) {
    if (a === "tare" && !s.picked.length) return { ...s, tare: r.gross };
    if (a.startsWith("apple-") && apples[i])
      return {
        ...s,
        picked: s.picked.includes(i)
          ? s.picked.filter((j) => i !== j)
          : [...s.picked, i],
      };
    if (a === "price" && s.tare === 120 && r.net === s.order)
      return { ...s, sale: true };
  } else {
    if (a === "another" && isComplete(s))
      return { ...initialState(s.id), order: s.order === 500 ? 600 : 500 };
    if (a === "undo") return { ...s, change: s.change.slice(0, -1) };
    if (a.startsWith("coin-") && coins.includes(i) && r.balance > 0)
      return { ...s, change: [...s.change, i] };
  }
  return s;
}
export function tools(s: State): [Action, string][] {
  if (s.id === "light" || s.id === "gravity") {
    if (isComplete(s)) return [];
    const verb = s.id === "light" ? "Lamp" : "Turn";
    const options: [Action, string][] = [];
    if (s.id === "light" || !s.days.length)
      options.push(["left", verb + " left"], ["right", verb + " right"]);
    if (s.direction) options.push(["day", "Next day"]);
    return options;
  }
  if (s.id === "rainwater") {
    if (!s.rained)
      return [
        ["connect", s.connected ? "Disconnect barrel" : "Connect barrel"],
        ["rain", "Run shower"],
      ];
    if (reading(s).lost) return [["retry", "Retry shower"]];
    return isComplete(s) ? [] : [["retry", "Retry irrigation"]];
  }
  if (isComplete(s)) return [["another", "Next customer"]];
  if (s.sale) return s.change.length ? [["undo", "Take back coin"]] : [];
  if (!s.picked.length && !s.tare) return [["tare", "Zero scale"]];
  return s.tare && reading(s).net === s.order ? [["price", "Price order"]] : [];
}
export const examples: Record<ProjectId, Action[]> = {
  light: ["right", "day", "day", "left", "day", "day"],
  gravity: ["left", "day", "day", "day", "day"],
  rainwater: [
    "connect",
    "rain",
    "bed-0",
    "bed-0",
    "bed-0",
    "bed-1",
    "bed-1",
    "bed-1",
    "bed-1",
    "bed-1",
  ],
  market: [
    "tare",
    "apple-0",
    "apple-1",
    "apple-4",
    "price",
    "coin-200",
    "coin-50",
    "coin-20",
    "coin-5",
  ],
};
