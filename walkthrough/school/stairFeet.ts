import * as T from "three";
export type ShoeContact = { position: T.Vector3; opacity: number };
export type Footmark = { x: number; y: number; z: number; yaw: number };

export type StairStep = {
  phase: number;
  weight: number;
  grade: number;
  marks: ReadonlyMap<number, Footmark>;
  leftEven: boolean;
};

const { smoothstep, clamp } = T.MathUtils;
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const across = v(-1, 0, 0);
const lateralAxis = v(0, 0, 1);
const level = new T.Quaternion().setFromRotationMatrix(
  new T.Matrix4().makeBasis(v(0, -1), v(0, 0, 1), across),
);

// Level the heel and forefoot together on Clara’s low heels. Her ankle is
// then 101 mm above the board. The root travels 6 mm above the surface.
const sole = 0.101;
level.multiply(new T.Quaternion().setFromAxisAngle(v(0, 0, 1), 0.041));
const upAxis = v(0, 1, 0);
export function stairFeet(model: T.Group) {
  const bone = (part: string) => model.getObjectByName("mixamorig" + part)!;
  const hips = bone("Hips");
  const rig = hips.parent!;
  const spine = bone("Spine1");
  const frame = new T.Matrix4(),
    inverse = new T.Matrix4();
  const axis = v(),
    line = v(),
    normal = v(),
    pole = v(),
    knee = v(),
    direction = v();
  const q = new T.Quaternion(),
    parent = new T.Quaternion(),
    heading = new T.Quaternion();
  const held: { bone: T.Object3D; original: T.Quaternion }[] = [];
  const register = (bone: T.Object3D) => {
    held.push({ bone, original: new T.Quaternion() });
    return bone;
  };
  register(spine);
  const feet = [1, -1].map((side) => {
    const prefix = side > 0 ? "Left" : "Right";
    const upper = register(bone(prefix + "UpLeg")),
      lower = register(bone(prefix + "Leg")),
      ankle = register(bone(prefix + "Foot")),
      toes = register(bone(prefix + "ToeBase"));
    return {
      side,
      upper,
      lower,
      ankle,
      toes,
      angle: new T.Quaternion(),
      hip: v(),
      goal: v(),
      heel: { position: v(), opacity: 0 },
      toe: { position: v(), opacity: 0 },
      a: lower.position.length(),
      b: ankle.position.length(),
    };
  });
  const contacts: ShoeContact[] = feet.flatMap((f) => [f.heel, f.toe]);
  let active = false,
    height = 0,
    lateral = 0;
  function orient(b: T.Object3D, rotation: T.Quaternion) {
    b.parent!.getWorldQuaternion(parent)
      .invert()
      .multiply(heading)
      .multiply(rotation);
    b.quaternion.slerp(parent, weight);
  }
  let weight = 0;
  const toePose = new T.Quaternion().setFromAxisAngle(v(0, 0, 1), Math.PI / 2);
  function aim(b: T.Object3D, dir: T.Vector3) {
    axis.crossVectors(normal, dir);
    orient(b, q.setFromRotationMatrix(frame.makeBasis(dir, axis, normal)));
  }
  return {
    restore() {
      if (!active) return;
      for (const joint of held) joint.bone.quaternion.copy(joint.original);
      rig.position.setX(lateral).setY(height);
      active = false;
    },
    apply(step: StairStep) {
      const { phase, grade, marks, leftEven } = step;
      weight = step.weight;
      active = true;
      height = rig.position.y;
      for (const joint of held) joint.original.copy(joint.bone.quaternion);
      model.getWorldQuaternion(heading);
      inverse.copy(model.matrixWorld).invert();
      const terrain = Math.abs(grade);
      // Transfer the centre of mass toward the supporting ankle before the
      // opposite foot passes it. Re-solve both legs after this small sway.
      lateral = rig.position.x;
      const support = (leftEven ? 1 : -1) * Math.cos(phase * Math.PI);
      rig.position.x += weight * support * (0.012 + terrain * 0.015);
      // Ease into weight-bearing before the other heel comes up. The
      // lowest point is at handover, not in the middle of a swing.
      const transfer = 0.5 - 0.5 * Math.cos(2 * Math.PI * phase);
      const centre = T.MathUtils.lerp(0.891, 0.837, terrain);
      let drop = hips.position.y + height - centre + 0.045 * transfer;
      for (const f of feet) {
        const { side, hip, goal } = f;
        f.upper.getWorldPosition(hip).applyMatrix4(inverse);
        const parity = (side === 1) === leftEven ? 0 : 1;
        const anchor = 2 * Math.floor((phase - parity) / 2) + parity;
        // Each shoe travels over the other foot’s mark, then holds through
        // the next swing. Give the toes time to clear the edge going up
        // and pass it before the heel descends on the return.
        const from = marks.get(anchor)!;
        const mid = marks.get(anchor + 1)!;
        const to = marks.get(anchor + 2)!;
        const t = clamp(phase - anchor - 0.5, 0, 1);
        const up = to.y > from.y;
        const down = to.y < from.y;
        // The ankle describes one arc between contacts, even though
        // the shoe passes two risers. Lead with the lift on the climb
        // and with the reach on the descent.
        const rising = mid.y > from.y;
        const dropping = mid.y > to.y;
        const forward = smoothstep(t, rising ? 0.18 : 0, dropping ? 0.82 : 1);
        const lift = (up || down ? 0.055 : 0.06) * Math.sin(Math.PI * t) ** 2;
        const swing = up ? t : 1 - t;
        const clearEdge = up ? rising : dropping;
        const twoRisers = from.y !== mid.y && mid.y !== to.y;
        const travel = clearEdge
          ? smoothstep(
              swing * (1.36 - 0.36 * swing),
              0,
              twoRisers ? 0.68 : 0.36,
            )
          : smoothstep(swing, 0.13, 0.71);
        const surface = up
          ? T.MathUtils.lerp(from.y, to.y, travel)
          : T.MathUtils.lerp(to.y, from.y, travel);
        // Follow the landing's arc through the passing position. A straight
        // line between the marks would cut across the planted shoe.
        const arc = 4 * forward * (1 - forward);
        const turn = from.yaw !== to.yaw;
        const pass = side * 0.164;
        const yaw =
          T.MathUtils.lerp(from.yaw, to.yaw, forward) +
          arc * (mid.yaw - 0.5 * (from.yaw + to.yaw)) -
          model.rotation.y;
        const angle = f.angle.setFromAxisAngle(upAxis, yaw).multiply(level);
        // Roll from heel to toe, flex the ankle to pass the next edge,
        // then level the sole before taking weight again. The local z
        // axis points to the guide's right in either direction of travel.
        const flex = up
          ? -0.245 + 0.35 * smoothstep(t, 0.12, 0.56)
          : down
            ? -0.175 - 0.085 * Math.sin(Math.PI * t)
            : -0.21 * Math.sin(Math.PI * t * 2);
        const roll = flex * Math.sin(Math.PI * t) ** 2;
        angle.multiply(q.setFromAxisAngle(lateralAxis, roll));
        goal.set(
          T.MathUtils.lerp(from.x, to.x, forward),
          surface + sole + lift,
          T.MathUtils.lerp(from.z, to.z, forward),
        );
        if (turn) {
          goal.x +=
            arc * (mid.x + pass * Math.cos(mid.yaw) - 0.5 * (from.x + to.x));
          goal.z +=
            arc * (mid.z - pass * Math.sin(mid.yaw) - 0.5 * (from.z + to.z));
        }
        goal.applyMatrix4(inverse);
        const reach = f.a + f.b - 0.006;
        const dy = Math.sqrt(
          Math.max(
            0,
            reach ** 2 - (hip.z - goal.z) ** 2 - (hip.x - goal.x) ** 2,
          ),
        );
        // Ease into the leg's reach limit on the inside of a turn. A
        // hard maximum snaps the pelvis as the planted knee straightens.
        const limit = hip.y - goal.y - dy;
        const blend = Math.max(0, 0.041 - Math.abs(drop - limit));
        drop = Math.max(drop, limit) + (blend * blend) / (4 * 0.041);
        // Fade the contact on the actual board as the heel lifts or
        // settles. A shadow moving between board heights floats in space.
        const y = (t < 0.5 ? from.y : to.y) - model.position.y + 0.006;
        f.heel.position.set(
          goal.x - Math.sin(yaw) * 0.03,
          y,
          goal.z - Math.cos(yaw) * 0.03,
        );
        f.toe.position.set(
          goal.x + Math.sin(yaw) * 0.125,
          y,
          goal.z + Math.cos(yaw) * 0.125,
        );
        f.heel.opacity = f.toe.opacity =
          1 - smoothstep(Math.min(t, 1 - t), 0, 0.18);
      }
      // Settle onto the supporting leg, then solve the two fixed-length
      // segments in the forward-facing knee plane.
      rig.position.y -= weight * drop;
      spine.rotateZ(weight * terrain * (grade > 0 ? 0.105 : 0.045));
      for (const {
        upper,
        lower,
        ankle,
        toes,
        hip,
        goal,
        a,
        b,
        side,
        angle,
      } of feet) {
        hip.y -= drop;
        line.subVectors(goal, hip);
        const d = clamp(line.length(), Math.abs(a - b) + 0.001, a + b - 0.001);
        line.normalize();
        const along = (a * a - b * b + d * d) / (2 * d);
        pole.set(side * 0.065, 0, 1);
        pole.addScaledVector(line, -pole.dot(line)).normalize();
        knee
          .copy(hip)
          .addScaledVector(line, along)
          .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)));
        normal.crossVectors(line, pole).normalize();
        aim(upper, direction.subVectors(knee, hip).normalize());
        aim(lower, direction.subVectors(goal, knee).normalize());
        orient(ankle, angle);
        toes.quaternion.slerp(toePose, weight);
      }
      return contacts;
    },
  };
}
