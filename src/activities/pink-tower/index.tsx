import { materialVersion } from "../shared/materialSession";
import { movementExample } from "../shared/example";
import { movements } from "../../content/en/movements";
import { towerCheck } from "../shared/checkWork";
import type { ActivityDefinition } from "../../domain/activity";
import { initialState, reduce, isComplete } from "./model";
import type { TowerState, TowerAction } from "./model";
import View from "./View2D";
const pinkTower: ActivityDefinition<TowerState, TowerAction> = {
  ...materialVersion("pink-tower"),
  requiredAssets: [],
  example: movementExample(initialState, reduce, (step) => {
    const c = movements.tower;
    step(c.choose, { type: "select", size: 10 });
    step(c.start, { type: "place", offset: 0 });
    for (let size = 9; size >= 1; size--) {
      step(
        size === 1 ? c.finish : c.next,
        { type: "select", size },
        { type: "place", offset: 0 },
      );
    }
  }),
  initialState,
  reduce,
  isComplete,
  checkWork: towerCheck,
  guidance: "Compare the sizes and look at the edges of your tower.",
  View,
};
export default pinkTower;
