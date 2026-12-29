import * as T from "three";
const { clamp } = T.MathUtils;
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export type Bone = (name: string) => T.Object3D;

// The rig points its local X down each limb. All arm lengths come from the
// bind pose, so moving a knob never stretches the guide's forearm or hand.
export function arm(bone: Bone, side: "Right" | "Left") {
  const upper = bone(side + "Arm");
  const fore = bone(side + "ForeArm");
  const hand = bone(side + "Hand");
  const a = fore.position.length(),
    b = hand.position.length();
  const shoulder = v(),
    line = v(),
    pole = v(),
    elbow = v();
  const humerus = v(),
    radius = v(),
    normal = v(),
    axis = v();
  const basis = new T.Matrix4();
  const rotation = new T.Quaternion();
  const inverse = new T.Quaternion();
  const set = (joint: T.Object3D, q: T.Quaternion) => {
    joint.parent!.getWorldQuaternion(inverse).invert();
    joint.quaternion.copy(inverse).multiply(q);
  };
  const aim = (joint: T.Object3D, direction: T.Vector3) => {
    axis.crossVectors(normal, direction);
    rotation.setFromRotationMatrix(basis.makeBasis(direction, axis, normal));
    set(joint, rotation);
  };
  const outside =
    side === "Right" ? v(-0.75, -0.17, -0.33) : v(0.71, -0.6, -0.53);
  const blend = v();
  const relaxed = side === "Right" ? v(-0.2, -0.73, -1) : v(0.2, -0.73, -1);
  return (
    wrist: T.Vector3,
    angle: T.Quaternion,
    resting: boolean | number = false,
    direction?: T.Vector3,
  ) => {
    upper.getWorldPosition(shoulder);
    line.subVectors(wrist, shoulder);
    const d = clamp(line.length(), Math.abs(a - b) + 0.001, a + b - 0.001);
    line.normalize();
    const along = (a * a - b * b + d * d) / (2 * d);
    const bend = Math.sqrt(Math.max(0, a * a - along * along));
    // Intersect the two reach spheres in a plane that keeps the elbow
    // out to the side and clear of the work.
    // A supporting hand coming off a knee gradually opens the elbow.
    const bendTowards =
      direction ?? blend.lerpVectors(outside, relaxed, Number(resting));
    pole
      .copy(bendTowards)
      .addScaledVector(line, -line.dot(bendTowards))
      .normalize();
    elbow
      .copy(shoulder)
      .addScaledVector(line, along)
      .addScaledVector(pole, bend);
    humerus.subVectors(elbow, shoulder).normalize();
    radius.subVectors(wrist, elbow).normalize();
    normal.crossVectors(radius, humerus).normalize();
    aim(upper, humerus);
    aim(fore, radius);
    set(hand, angle);
  };
}
