import {
  MathUtils,
  type Group,
  type Object3D,
  Quaternion,
  Vector3,
  Matrix4,
} from "three";
import { arm } from "./arm";

const { smoothstep } = MathUtils;

// A change of footing lasts several breaths. A glance is shorter, with a
// pause to look at the work before turning back. Offset these independently
// of the recorded clip so neighbours don't mirror each other.
function interval(
  t: number,
  start: number,
  settle: number,
  release: number,
  end: number,
) {
  return smoothstep(t, start, settle) - smoothstep(t, release, end);
}

export function restTiming(t: number) {
  const stance = t % 17.4;
  const eyes = t % 22.8;
  const inhale = Math.sin(1.58 * t + 0.34 * Math.sin(0.52 * t));
  const balance =
    interval(stance, 0.2, 2.1, 5.6, 7.3) -
    interval(stance, 8.3, 10.8, 14.4, 16.9);
  const glance =
    interval(eyes, 2.1, 2.36, 3.8, 4.24) -
    0.82 * interval(eyes, 8.6, 8.97, 10.18, 10.54) +
    0.56 * interval(eyes, 17.1, 17.35, 18.05, 18.46);
  return { inhale, balance, glance };
}

// Rest one hand over the other in front of the waist. The two wrists
// settle a little apart in depth, and the supporting hand arrives first.
function restingHands(model: Group, waist: Object3D) {
  const joint = (name: string) => model.getObjectByName("mixamorig" + name)!;
  const body = new Quaternion(),
    palm = new Quaternion();
  const centre = new Vector3(),
    wrist = new Vector3(),
    elbow = new Vector3();
  const hands = (["Left", "Right"] as const).map((side) => {
    const sign = side === "Left" ? 1 : -1;
    const reach = arm(joint, side);
    const chain = ["Arm", "ForeArm", "Hand"].map((n) => ({
      bone: joint(side + n),
      pose: new Quaternion(),
    }));
    const along = new Vector3(-sign, -0.75, 0).normalize();
    const inward = new Vector3(0, 0, -1);
    const orientation = new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(
        along,
        inward,
        new Vector3().crossVectors(along, inward),
      ),
    );
    return { sign, reach, chain, orientation };
  });
  return (time: number, weight: number) => {
    const t = time % 19.6;
    if (t < 4.2 || t > 12) return;
    model.getWorldQuaternion(body);
    waist.getWorldPosition(centre);
    for (const { sign, reach, chain, orientation } of hands) {
      const behind = sign === 1;
      const blend =
        weight *
        (behind
          ? interval(t, 4.2, 5.6, 10.5, 12)
          : interval(t, 4.48, 5.98, 10.16, 11.67));
      if (!blend) continue;
      for (const { bone, pose } of chain) pose.copy(bone.quaternion);
      wrist
        .set(sign * 0.085, behind ? -0.135 : -0.133, behind ? 0.158 : 0.213)
        .applyQuaternion(body)
        .add(centre);
      elbow.set(sign * 0.54, -1, -0.46).applyQuaternion(body);
      reach(wrist, palm.copy(body).multiply(orientation), false, elbow);
      for (const { bone, pose } of chain)
        bone.quaternion.slerp(pose, 1 - blend);
    }
  };
}

// Add small differences of posture above the hips. The recorded stance
// controls the shoes and knees. On this rig the legs branch below Spine1.
export function standingRest(model: Group, phase: number) {
  const adjusted: { bone: Object3D; sample: Quaternion }[] = [];
  function joint(name: string) {
    const bone = model.getObjectByName("mixamorig" + name)!;
    adjusted.push({ bone, sample: bone.quaternion.clone() });
    return bone;
  }
  const waist = joint("Spine1"),
    chest = joint("Spine2"),
    neck = joint("Neck");
  const settleHands = restingHands(model, waist);
  const arms = (["Left", "Right"] as const).map((side) => ({
    sign: side === "Left" ? 1 : -1,
    upper: joint(side + "Arm"),
    fore: joint(side + "ForeArm"),
    hand: joint(side + "Hand"),
  }));
  let applied = false;
  return {
    // Restore the recorded pose before Three compares samples.
    // In particular a repeated frame must never accumulate a small rotation.
    restore() {
      if (!applied) return;
      for (const { bone, sample } of adjusted) bone.quaternion.copy(sample);
      applied = false;
    },
    apply(time: number, amount: number, freeHands = true) {
      if (amount <= 0) return;
      for (const { bone, sample } of adjusted) sample.copy(bone.quaternion);
      applied = true;
      const t = time + phase;
      const { balance, inhale } = restTiming(t);
      const { glance: turn, balance: priorBalance } = restTiming(t - 0.31);
      // Along the spine the local X points up, Y forwards and Z sideways.
      waist.rotateY(-0.049 * balance * amount);
      waist.rotateZ((0.012 - 0.015 * inhale) * amount);
      chest.rotateX((0.105 * turn + 0.052 * balance) * amount);
      chest.rotateY(0.025 * balance * amount);
      chest.rotateZ(-0.014 * inhale * amount);
      neck.rotateY((0.04 * balance - 0.049 * turn) * amount);
      neck.rotateZ((0.026 * inhale + 0.044 * Math.abs(turn)) * amount);
      // One elbow softens as the opposite side bears more weight. A small
      // delayed wrist adjustment keeps the fingers loose beside the thigh.
      for (const { sign, upper, fore, hand } of arms) {
        const shift = Math.max(0, -sign * balance);
        const settle = Math.max(0, -sign * priorBalance);
        upper.rotateZ(-(0.046 + 0.057 * shift + 0.012 * inhale) * amount);
        upper.rotateY(-sign * (0.022 + 0.025 * shift) * amount);
        fore.rotateZ(-(0.057 + 0.228 * shift) * amount);
        fore.rotateX(sign * 0.23 * settle * amount);
        hand.rotateY(sign * (0.065 + 0.12 * settle) * amount);
        hand.rotateZ((0.016 + 0.056 * settle) * amount);
      }
      if (freeHands) settleHands(t, amount);
    },
  };
}
