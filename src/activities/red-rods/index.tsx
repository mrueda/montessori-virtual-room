import { materialVersion } from "../shared/materialSession";
import { movementExample } from "../shared/example";
import { showSequence } from "../ordered-sequence/example";
import { sequenceCheck } from "../shared/checkWork";
import type {
  ActivityDefinition,
  ActivityViewProps,
} from "../../domain/activity";
import { activityContent } from "../../content/en/activities";
import OrderedSequenceView from "../ordered-sequence/OrderedSequenceView";
import { initialState, isComplete, reduce } from "../ordered-sequence/model";
import type {
  OrderedSequenceAction,
  OrderedSequenceState,
} from "../ordered-sequence/model";

const copy = activityContent["red-rods"];

function View(
  props: ActivityViewProps<OrderedSequenceState, OrderedSequenceAction>,
) {
  return (
    <OrderedSequenceView
      {...props}
      variant="red-rods"
      instruction={copy.instruction}
      guidanceText={copy.guidance}
    />
  );
}

const definition: ActivityDefinition<
  OrderedSequenceState,
  OrderedSequenceAction
> = {
  ...materialVersion("red-rods"),
  requiredAssets: [],
  example: movementExample(initialState, reduce, (step) => {
    showSequence(step, "rods");
  }),
  initialState,
  reduce,
  isComplete,
  checkWork: sequenceCheck,
  guidance: copy.guidance,
  View,
};

export default definition;
