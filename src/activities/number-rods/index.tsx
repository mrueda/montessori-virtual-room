import { materialVersion } from "../shared/materialSession";
import { movementExample } from "../shared/example";
import { movements } from "../../content/en/movements";
import { showSequence } from "../ordered-sequence/example";
import type {
  ActivityDefinition,
  ActivityViewProps,
} from "../../domain/activity";
import { activityContent } from "../../content/en/activities";
import OrderedSequenceView from "../ordered-sequence/OrderedSequenceView";
import { initialState, isComplete, reduce, checkWork } from "./model";
import type { NumberRodsAction, NumberRodsState } from "./model";
import QuantityExploration from "./QuantityExploration";

const copy = activityContent["number-rods"];

function View(props: ActivityViewProps<NumberRodsState, NumberRodsAction>) {
  return (
    <>
      <OrderedSequenceView
        {...props}
        variant="number-rods"
        instruction={copy.instruction}
        guidanceText={copy.guidance}
      />
      <QuantityExploration {...props} />
    </>
  );
}

const definition: ActivityDefinition<NumberRodsState, NumberRodsAction> = {
  ...materialVersion("number-rods"),
  requiredAssets: [],
  example: movementExample(initialState, reduce, (step) => {
    showSequence(step, "rods");
    const c = movements.number;
    step(c.count, { type: "count-rod", size: 3 });
    c.touches.forEach((text, index) =>
      step(text, { type: "touch-section", index }),
    );
    step(c.name, { type: "show-name" });
  }),
  initialState,
  reduce,
  isComplete,
  checkWork,
  guidance: copy.guidance,
  View,
};

export default definition;
