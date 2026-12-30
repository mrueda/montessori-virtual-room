import { useState } from "react";
import { X, Leaf, ArrowRight } from "lucide-react";
import { served, settings, finished } from "./kitchen";
import "./meal.css";

const prep = [
  ["Pick the leafy greens for our salad.", "Harvest lettuce"],
  ["Now pull the red roots from the soil.", "Harvest radishes"],
  ["Back in the kitchen, start with clean hands.", "Wash hands"],
  ["Rinse the lettuce and radishes under the tap.", "Rinse vegetables"],
  ["Tear the lettuce into small pieces over the bowl.", "Tear lettuce"],
  ["An adult sliced the radishes. Add the slices.", "Add radishes"],
  ["Gently mix the leaves and radishes together.", "Toss salad"],
  ["The salad is ready. Take it to the pergola.", "Serve salad and sit down"],
];
const locations = [
  ["Across the bench", "On the table", "Under the bench"],
  ["Center of the mat", "Beside the mat", "On the bench"],
  ["Above the plate", "Right of the plate", "Left of the plate"],
  ["Left of the plate", "Right of the plate", "On the plate"],
  ["Upper right", "Lower left", "On the plate"],
];
const correct = [1, 0, 2, 1, 0];
const hints = [
  "Give each person a mat on the tabletop.",
  "Leave space on both sides for utensils.",
  "The fork goes on the left.",
  "The spoon goes to the right.",
  "Put the cup just above the spoon.",
];
export function GardenMeal({
  step,
  act,
}: {
  step: number;
  act: (cmd: "next" | "again" | "close") => void;
}) {
  const [hint, setHint] = useState("");
  const index = (step - served) % settings.length;
  const done = step === finished;
  const title = done
    ? "A picnic for two"
    : step < 2
      ? "Kitchen garden"
      : step < served
        ? "Garden salad"
        : "Place " +
          (step < served + settings.length ? "one" : "two") +
          " of two";
  return (
    <section className="garden-meal" role="dialog" aria-label="Garden to table">
      <div className="meal-heading">
        <Leaf size={19} />
        {title}
        <progress value={step} max={finished} />
        <button aria-label="Leave activity" onClick={() => act("close")}>
          <X />
        </button>
      </div>
      <div className="meal-card">
        <strong aria-live="polite">
          {done
            ? "Both places are set. Enjoy your salad!"
            : step < served
              ? prep[step][0]
              : "Where does the " + settings[index] + " go?"}
        </strong>
        {hint && <div role="status">{hint}</div>}
        <div className="meal-choices">
          {done ? (
            <>
              <button onClick={() => act("again")}>Make another salad</button>
              <button onClick={() => act("close")}>Stand up</button>
            </>
          ) : step < served ? (
            <button onClick={() => act("next")}>
              {prep[step][1]}
              <ArrowRight size={17} />
            </button>
          ) : (
            locations[index].map((label, i) => (
              <button
                key={label}
                onClick={() => {
                  if (i !== correct[index]) {
                    setHint(hints[index]);
                    return;
                  }
                  setHint("");
                  act("next");
                }}
              >
                {label}
              </button>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
