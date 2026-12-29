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

const copy = activityContent["broad-stair"];

function View(
  props: ActivityViewProps<OrderedSequenceState, OrderedSequenceAction>,
) {
  return (
    <OrderedSequenceView
      {...props}
      variant="broad-stair"
      instruction={copy.instruction}
      guidanceText={copy.guidance}
    />
  );
}

const definition: ActivityDefinition<
  OrderedSequenceState,
  OrderedSequenceAction
> = {
  ...materialVersion("broad-stair"),
  requiredAssets: [],
  example: movementExample(initialState, reduce, (step) => {
    showSequence(step, "stair");
  }),
  initialState,
  reduce,
  isComplete,
  checkWork: sequenceCheck,
  guidance: copy.guidance,
  View,
};

export default definition;
