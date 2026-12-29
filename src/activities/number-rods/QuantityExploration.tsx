import type { CSSProperties } from "react";
import type { ActivityViewProps } from "../../domain/activity";
import { quantityCopy as c } from "../../content/en/number-rods";
import { rodColors } from "../../content/materialColors";
import type { NumberRodsAction, NumberRodsState } from "./model";
import type { SequenceSize } from "../ordered-sequence/model";
export default function QuantityExploration({
  state,
  dispatch,
}: ActivityViewProps<NumberRodsState, NumberRodsAction>) {
  return (
    <section className="quantity-exploration" aria-labelledby="quantity-title">
      <h2 id="quantity-title">{c.title}</h2>
      <p>{c.introduction}</p>
      <div className="work-controls">
        <label>
          {c.choose}{" "}
          <select
            aria-label={c.choose}
            value={state.countingRod}
            onChange={(e) =>
              dispatch({
                type: "count-rod",
                size: Number(e.target.value) as SequenceSize,
              })
            }
          >
            {c.words.map((_, i) => (
              <option key={i} value={i + 1}>
                {i + 1} {i ? "sections" : "section"}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="quantity-rod" aria-label="Counting rod sections">
        {Array.from({ length: state.countingRod }, (_, index) => {
          const touches = state.touches.flatMap((section, i) =>
            section === index ? [i + 1] : [],
          );
          return (
            <button
              key={index}
              className="quantity-section"
              style={
                {
                  "--piece-color": rodColors[index % 2],
                } as CSSProperties
              }
              aria-label={c.label(index)}
              onClick={() => dispatch({ type: "touch-section", index })}
            >
              <span aria-hidden="true">{touches.join(", ")}</span>
              <span className="sr-only">{touches.length} touches</span>
            </button>
          );
        })}
      </div>
      <p className="quantity-count-note" role="status">
        {c.count(state.touches.length)}
        {state.named &&
          ` · This quantity is ${c.words[state.countingRod - 1]}.`}
      </p>
      <div className="work-controls quantity-actions">
        <button
          className="secondary-button"
          disabled={!state.touches.length}
          onClick={() => dispatch({ type: "undo-touch" })}
        >
          {c.undo}
        </button>
        <button
          className="secondary-button"
          onClick={() => dispatch({ type: "repeat-count" })}
        >
          {c.repeat}
        </button>
        <button
          className="secondary-button"
          onClick={() => dispatch({ type: "show-name" })}
        >
          {c.name}
        </button>
      </div>
      <p className="work-caption">{c.note}</p>
    </section>
  );
}
