import { lazy } from "react";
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
  id: "number-rods",
  version: 2,
  requiredAssets: [],
  demonstration: () =>
    import("../../content/demonstrations").then(
      (module) => module.demonstrations["number-rods"],
    ),
  initialState,
  reduce,
  isComplete,
  checkWork,
  guidance: copy.guidance,
  View,
  View3D: lazy(() => import("./View3D")),
};

export default definition;
