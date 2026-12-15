import {
  observations,
  samples,
  boundary,
} from "../../src/activities/soil-study/model";
import { lesson } from "./lesson";
import { ink, ivory, red } from "./surface";
type State = {
  step: number;
  sample: number;
  mark: number;
  miss: boolean;
  records: number[];
};
type Action = { type: "next" } | { type: "mark" | "start"; value: number };
const initialState = (): State => ({
  step: 0,
  sample: 0,
  mark: 0,
  miss: false,
  records: [],
});
function reduce(s: State, a: Action): State {
  if (a.type === "start")
    return { ...initialState(), sample: a.value, records: s.records };
  if (a.type === "mark") return { ...s, mark: a.value, miss: false };
  if (s.step >= 2 && s.mark !== boundary(s.sample, s.step - 2))
    return { ...s, miss: true };
  return {
    ...s,
    step: s.step + 1,
    records: s.step === 4 ? [...new Set([...s.records, s.sample])] : s.records,
  };
}
export const soil = lesson(
  {
    initialState,
    reduce,
    isComplete: (s) => s.step === 5,
    checkWork: () => "Compare the line with the sediment edge.",
  },
  (p, s, act) => {
    const layer = s.step - 2,
      reading = observations[layer],
      sample = samples[s.sample];
    p.lab = { ...s, set: (value) => act({ type: "mark", value }) };
    const x = 292;
    p.piece("jar", x, 480, s.step === 1 ? 181 : 141, () => {
      // The sample lies along local Z. Turn the whole group upright on the desk.
      const color = [
        "#a8cdd3",
        "#866442",
        "#a88964",
        "#ccb18b",
        "#ded6b4",
        "#c7d7cc",
      ][s.step];
      p.disk(0, 0, 131, 428, color, 0);
      if (!s.step) p.disk(0, 0, 132, 285, "#855b3b", 0);
      observations.forEach(({ color }, i) => {
        if (i <= layer)
          p.disk(
            0,
            0,
            133,
            sample.layers[i] * 5.7,
            color,
            boundary(s.sample, i - 1) * 5.7,
          );
      });
      p.disk(0, 0, 140, 12, "#87a9a7", -10);
      p.disk(0, 0, 141, 32, ink, 428);
      if (reading) p.disk(0, 0, 137, 5, red, s.mark * 5.7);
    }).rotation.x = -Math.PI / 2;
    p.box(496, 280, 85, 431, 15, ivory, 125);
    for (let i = 0; i <= 60; i += 5) {
      const z = 480 - i * 5.7;
      p.box(470, z, i % 10 ? 14 : 27, 3, 3, ink, 140);
      if (i % 10 === 0) p.label(i, 509, z, 31, 145);
    }
    p.label(sample.name, 750, 169, 44);
    p.label(
      reading
        ? reading.time
        : s.step === 0
          ? "Soil + water"
          : s.step === 1
            ? "Mixed sample"
            : "Field notes",
      750,
      248,
      39,
    );
    if (reading) p.label(reading.particle, 750, 324, 38);
    p.message = s.miss
      ? "The line is " +
        (s.mark > boundary(s.sample, layer) ? "above" : "below") +
        " the sediment edge."
      : reading
        ? "Mark the top of the " + reading.particle.toLowerCase() + " layer."
        : s.step === 5
          ? "Compare the proportions in each garden bed."
          : "Simulated soil samples · Time is compressed.";
    if (s.step === 5)
      p.tool(
        s.records.length === 1 ? "Test the other bed" : "Repeat investigation",
        () => act({ type: "start", value: 1 - s.sample }),
      );
    else
      p.tool(
        s.step === 0
          ? "Seal and shake"
          : s.step === 1
            ? "Observe at 1 minute"
            : s.step === 4
              ? "Record results"
              : "Mark and advance to " + observations[layer + 1].time,
        () => act({ type: "next" }),
      );
  },
  [[{ type: "next" }], [{ type: "next" }], [{ type: "mark", value: 30 }]],
);
