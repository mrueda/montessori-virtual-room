import { materialVersion } from "../shared/materialSession";
import { movementExample } from "../shared/example";
import { movements } from "../../content/en/movements";
import { transferCheck } from "../shared/checkWork";
import type {
  ActivityDefinition,
  ActivityViewProps,
} from "../../domain/activity";
import type { TransferState, TransferAction } from "./model";
import { initialState, reduce, isComplete } from "./model";
import { activityContent } from "../../content/en/activities";
const copy = activityContent.transferring;
function View({
  state,
  dispatch,
  guidance,
}: ActivityViewProps<TransferState, TransferAction>) {
  return (
    <section>
      <p className="activity-instruction">{copy.instruction}</p>
      <div className="transfer-work work-surface">
        {(["left", "right"] as const).map((bowl) => (
          <div key={bowl} className="transfer-bowl-group">
            <div className="transfer-bowl">
              <button
                className="bowl-target"
                disabled={state.selected === null}
                aria-label={`Place in ${bowl} bowl`}
                onClick={() => dispatch({ type: "place", bowl })}
              />
              <div className="bowl-objects">
                {state.bowls.map((b, id) =>
                  b === bowl ? (
                    <button
                      key={id}
                      className="transfer-object"
                      aria-label={`Select object ${id + 1}`}
                      aria-pressed={state.selected === id}
                      onClick={() => dispatch({ type: "select", id })}
                    >
                      <span />
                    </button>
                  ) : null,
                )}
              </div>
            </div>
            <p className="surface-label">
              {bowl === "left" ? "THE FIRST BOWL" : "THE OTHER BOWL"}
            </p>
          </div>
        ))}
      </div>
      <p className="fit-observation" aria-live="polite">
        {state.selected === null
          ? "Choose one object to begin."
          : "An object is selected. Touch the open space in either bowl to release it."}
      </p>
      {guidance && <p className="gentle-note">{copy.guidance}</p>}
    </section>
  );
}
const definition: ActivityDefinition<TransferState, TransferAction> = {
  ...materialVersion("transferring"),
  requiredAssets: [],
  example: movementExample(initialState, reduce, (step) => {
    const c = movements.transferring;
    step(c.choose, { type: "select", id: 0 });
    step(c.start, { type: "place", bowl: "right" });
    for (let id = 1; id < 6; id++)
      step(
        id === 5 ? c.finish : c.next,
        { type: "select", id },
        { type: "place", bowl: "right" },
      );
  }),
  initialState,
  reduce,
  isComplete,
  checkWork: transferCheck,
  guidance: copy.guidance,
  View,
};
export default definition;
