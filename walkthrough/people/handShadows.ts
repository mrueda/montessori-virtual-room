import * as T from "three";
import type { PresentationId } from "../../src/content/en/presentations";
import { contactShadows } from "./contactShadows";
import { digits } from "./grip";

// Surface heights measured from the presentation's origin. Thin boards
// catch the penumbra above the table. Larger pieces occlude it by depth.
const surfaces: Partial<Record<PresentationId, number>> = {
  "table-setting": 0.004,
  "dressing-frame": 0.04,
  pouring: 0.0156,
  "metal-insets": 0.002,
  "cell-model": 0.015,
  "fraction-insets": 0.013,
  "shape-puzzle": 0.016,
  "world-puzzle-map": 0.0185,
  checkerboard: 0.016,
  "stamp-game": 0.003,
};

export function handShadows(guide: T.Group, root: T.Group, id: PresentationId) {
  const level = surfaces[id] ?? 0;
  const joints = ["Left", "Right"].map((side) => {
    const joint = (suffix: string) =>
      guide.getObjectByName("mixamorig" + side + "Hand" + suffix)!;
    return {
      hand: joint(""),
      knuckle: joint("Middle1"),
      tips: digits.map((f) => joint(f + "3")),
    };
  });
  const { patch, update } = contactShadows(
    root,
    "Hand shadows",
    joints.length * (digits.length + 1),
  );
  const centre = new T.Vector3(),
    along = new T.Vector3(),
    knuckle = new T.Vector3();
  const local = new T.Matrix4();
  const read = (object: T.Object3D, out: T.Vector3) =>
    out.setFromMatrixPosition(object.matrixWorld).applyMatrix4(local);
  let index = 0;
  function place(palm: boolean) {
    const y =
      id === "cylinder-blocks" && Math.abs(centre.z + 0.126) < 0.04
        ? 0.05
        : level;
    const gap = centre.y - y;
    // The heels of the hands can drop to the knees below the work.
    const height = Math.max(0, gap - (palm ? 0.022 : 0.009));
    const opacity =
      ((T.MathUtils.smoothstep(gap, -0.01, 0.008) * (palm ? 0.46 : 0.55)) /
        (1 + height * (palm ? 15 : 56))) *
      (1 - T.MathUtils.smoothstep(height, 0.12, 0.255));
    centre.x += 0.18 * height;
    centre.z -= 0.08 * height;
    const spread = height * (palm ? 0.57 : 0.39);
    patch(
      index++,
      centre,
      along,
      (palm ? 0.074 : 0.018) + spread,
      (palm ? 0.097 : 0.03) + spread,
      opacity,
      y + 0.00055,
    );
  }
  return () => {
    index = 0;
    root.updateWorldMatrix(true, false);
    local.copy(root.matrixWorld).invert();
    for (const { hand, knuckle: middle, tips } of joints) {
      hand.updateWorldMatrix(true, true);
      read(hand, centre);
      read(middle, knuckle);
      along.subVectors(knuckle, centre).setY(0).normalize();
      centre.lerp(knuckle, 0.65);
      place(true);
      for (const tip of tips) {
        read(tip, centre);
        place(false);
      }
    }
    update();
  };
}
