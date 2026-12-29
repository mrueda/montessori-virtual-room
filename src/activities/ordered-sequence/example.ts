import { movements } from "../../content/en/movements";
import { sequenceSizes, type OrderedSequenceAction } from "./model";

export function showSequence(
  step: (caption: string, ...actions: OrderedSequenceAction[]) => void,
  variant: "rods" | "stair",
) {
  const copy = movements[variant];
  step(copy.choose, { type: "select", size: 10 });
  step(copy.start, { type: "place" });
  for (const size of [...sequenceSizes].reverse().slice(1)) {
    step(
      size === 1 ? copy.finish : copy.next,
      { type: "select", size },
      { type: "place" },
    );
  }
}
