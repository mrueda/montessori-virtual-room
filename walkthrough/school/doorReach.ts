import * as T from "three";

type Side = "Left" | "Right";
const { smoothstep, clamp } = T.MathUtils;

// Joint flexion in radians from knuckle to tip. The pull has a 19 mm
// radius, the lever 16 mm. Both grips oppose the thumb to the fingers.
const curls = {
  Thumb: [
    [1.058, 0.197, 0.16],
    [0.995, 0.24, 0.21],
  ],
  Index: [
    [0.875, 1.01, 0.6],
    [0.955, 1.11, 0.75],
  ],
  Middle: [
    [0.974, 1.02, 0.67],
    [1.01, 1.18, 0.74],
  ],
  Ring: [
    [0.69, 1.1, 0.54],
    [0.79, 1.18, 0.59],
  ],
  Pinky: [
    [0.197, 1.13, 0.61],
    [0.234, 1.205, 0.67],
  ],
};

function arm(model: T.Group, side: Side) {
  const sign = side === "Right" ? 1 : -1;
  const joints: { bone: T.Object3D; rest: T.Quaternion }[] = [];
  function joint(name: string) {
    const bone = model.getObjectByName("mixamorig" + side + name)!;
    const entry = { bone, rest: new T.Quaternion() };
    joints.push(entry);
    return entry;
  }
  const upper = joint("Arm"),
    fore = joint("ForeArm"),
    hand = joint("Hand");
  const chain = [upper, fore, hand];
  const a = fore.bone.position.length(),
    b = hand.bone.position.length();
  const fingers = Object.entries(curls).flatMap(([name, grips]) =>
    grips[0].map((_, i) => {
      const thumb = name === "Thumb" && !i;
      const pose = (flex: number) =>
        new T.Quaternion().setFromEuler(
          new T.Euler(
            thumb ? -2.31 * sign : 0,
            thumb ? 0.19 * sign : 0,
            flex,
            "ZYX",
          ),
        );
      return {
        ...joint("Hand" + name + (i + 1)),
        open: pose(thumb ? 1.26 : 0.13),
        pull: pose(grips[0][i]),
        lever: pose(grips[1][i]),
      };
    }),
  );
  const shoulder = new T.Vector3(),
    line = new T.Vector3(),
    elbow = new T.Vector3();
  const lower = new T.Vector3(),
    normal = new T.Vector3(),
    axis = new T.Vector3();
  const basis = new T.Matrix4(),
    euler = new T.Euler();
  const body = new T.Quaternion(),
    palm = new T.Quaternion(),
    rotation = new T.Quaternion();
  const inverse = new T.Quaternion(),
    identity = new T.Quaternion();
  function orient(bone: T.Object3D, x: T.Vector3) {
    // The local X axis follows the limb. Z is the elbow hinge.
    axis.crossVectors(normal, x);
    rotation.setFromRotationMatrix(basis.makeBasis(x, axis, normal));
    bone.quaternion
      .copy(bone.parent!.getWorldQuaternion(inverse).invert())
      .multiply(rotation);
  }
  return {
    restore() {
      for (const { bone, rest } of joints) bone.quaternion.copy(rest);
    },
    apply(target: T.Vector3, weight: number) {
      for (const { bone, rest } of joints) rest.copy(bone.quaternion);
      model.getWorldQuaternion(body);
      upper.bone.getWorldPosition(shoulder);
      // The entrance pull is vertical. The lower classroom lever swings
      // down around a rose 110 mm from the grip. Follow that rotation.
      const vertical = target.y > 1.14;
      const press = Math.asin(clamp(1.1 - target.y, 0, 0.05) / 0.11);
      const roll = vertical ? (-sign * Math.PI) / 2 : Math.PI - sign * press;
      palm
        .copy(body)
        .multiply(
          rotation.setFromEuler(euler.set(roll, -Math.PI / 2, 0, "YXZ")),
        );

      const close = smoothstep(weight, 0.74, 1);
      // Approach from the open side before curling the fingers around the bar.
      const offset = axis.set(
        0.088,
        (vertical ? 0.038 : 0.035) + 0.035 * (1 - close),
        -0.01 * sign,
      );
      line.subVectors(target, shoulder).sub(offset.applyQuaternion(palm));
      // When the door swings out of reach, keep a slight elbow bend and
      // never chase the handle behind the body or through the chest.
      line.applyQuaternion(inverse.copy(body).invert());
      if (!vertical) {
        // Lift the open hand over the lever before reaching forward. A
        // direct blend from the resting arm would pass through it.
        const lift =
          smoothstep(weight, 0.22, 0.52) * (1 - smoothstep(weight, 0.58, 0.78));
        line.z -= 0.16 * lift;
        line.y += 0.08 * lift;
      }
      line.x = clamp(line.x, -0.22, 0.22);
      line.y = clamp(line.y, -0.4, 0);
      line.z = Math.max(line.z, 0.12);
      line.applyQuaternion(body);
      const distance = clamp(line.length(), 0.2, a + b - 0.004);
      line.normalize();
      const along = (a * a - b * b + distance * distance) / (2 * distance);
      const bend = Math.sqrt(Math.max(0, a * a - along * along));
      // The intersection of the upper and lower arm reach spheres is a
      // circle. Choose the elbow below the shoulder and outside the torso.
      elbow.set(-sign * 0.42, -0.85, -0.48).applyQuaternion(body);
      elbow
        .addScaledVector(line, -line.dot(elbow))
        .normalize()
        .multiplyScalar(bend)
        .addScaledVector(line, along);
      lower.copy(line).multiplyScalar(distance).sub(elbow).normalize();
      elbow.normalize();
      normal.crossVectors(lower, elbow).normalize();
      orient(upper.bone, elbow);
      orient(fore.bone, lower);
      const forward = axis.set(1, 0, 0).applyQuaternion(palm);
      const flexion = lower.angleTo(forward);
      if (flexion > 0.72) {
        rotation
          .setFromUnitVectors(forward, lower)
          .slerp(identity, 0.72 / flexion);
        palm.premultiply(rotation);
      }
      hand.bone.quaternion
        .copy(fore.bone.getWorldQuaternion(inverse).invert())
        .multiply(palm);

      const reach = smoothstep(weight, 0, 0.78);
      for (const entry of chain)
        entry.bone.quaternion.slerp(entry.rest, 1 - reach);
      for (const { bone, rest, open, pull, lever } of fingers)
        bone.quaternion
          .copy(open)
          .slerp(vertical ? pull : lever, close)
          .slerp(rest, 1 - reach);
    },
  };
}

/** Call restore before sampling the next mixer frame, then apply after
 * positioning the feet. The door supplies its grip centre in world metres. */
export function createDoorReach(model: T.Group) {
  const arms = { Left: arm(model, "Left"), Right: arm(model, "Right") };
  let active: ReturnType<typeof arm> | undefined;
  function restore() {
    active?.restore();
    active = undefined;
  }
  return {
    restore,
    apply(target: T.Vector3, side: Side, weight: number) {
      restore();
      if (weight <= 0) return;
      active = arms[side];
      active.apply(target, weight);
    },
  };
}
