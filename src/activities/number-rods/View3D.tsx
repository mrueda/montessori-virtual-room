import type { ActivityViewProps } from "../../domain/activity";
import { activityContent } from "../../content/en/activities";
import OrderedSequence3D from "../ordered-sequence/OrderedSequence3D";
import type { NumberRodsAction, NumberRodsState } from "./model";
import QuantityExploration from "./QuantityExploration";

export default function View3D(
  props: ActivityViewProps<NumberRodsState, NumberRodsAction>,
) {
  return (
    <>
      <OrderedSequence3D
        {...props}
        variant="number-rods"
        guidanceText={activityContent["number-rods"].guidance}
      />
      <QuantityExploration {...props} />
    </>
  );
}
