import * as T from "three";
import stride from "./walk.json";

export const walkSpeed = stride.distance / stride.duration;

// Sample a closed curve once at load time. Linear interpolation of the 18
// captured poses changes joint velocity abruptly, including at the seam.
function smoothCycle(values: number[], size: 3 | 4) {
  const samples = values.length / size;
  const frames: number[] = [];
  for (let i = 0; i < samples; i++) {
    const pose = (delta: number) => {
      const offset = ((i + delta + samples) % samples) * size;
      const v = values.slice(offset, offset + size);
      // q and -q represent the same pose. Use the short arc across the seam.
      if (
        size === 4 &&
        v.reduce((sum, n, j) => sum + n * values[i * size + j], 0) < 0
      )
        return v.map((n) => -n);
      return v;
    };
    const a = pose(-1),
      b = pose(0),
      c = pose(1),
      d = pose(2);
    for (let t = 0; t < 1; t += 0.25) {
      const frame = b.map((n, k) => {
        const slope = c[k] - a[k];
        const out = d[k] - n;
        const delta = c[k] - n;
        return (
          n +
          0.5 *
            t *
            (slope +
              t * (6 * delta - 2 * slope - out + t * (slope + out - 4 * delta)))
        );
      });
      const norm = size === 4 ? Math.hypot(...frame) : 1;
      for (const n of frame) frames.push(n / norm);
    }
  }
  frames.push(...values.slice(0, size));
  return frames;
}

// The standing rigs share Avatar Studio's Walk (public/guide/source.md).
// The clip was retargeted offline in local +Z. Each 66 cm step keeps the
// planted toe fixed while the hips rise and the opposite knee swings through.
// The caller supplies forward movement, so only the hip sway is stored.
function makeClip() {
  const hips = smoothCycle(
    stride.hips.map((n) => n / 10000),
    3,
  );
  const count = hips.length / 3 - 1;
  const times = Array.from(
    { length: count + 1 },
    (_, i) => (i * stride.duration) / count,
  );
  const tracks: T.KeyframeTrack[] = [
    new T.VectorKeyframeTrack("mixamorigHips.position", times, hips),
  ];
  const q = new T.Quaternion();
  for (const [name, packed] of Object.entries(stride.rotations)) {
    // The fingers each have a single relaxed rotation. Jaw, eyes and
    // expressions are controlled independently by the guide.
    const values: number[] = [];
    for (let i = 0; i < packed.length; i += 4)
      q.fromArray(packed, i).normalize().toArray(values, i);
    tracks.push(
      new T.QuaternionKeyframeTrack(
        "mixamorig" + name + ".quaternion",
        values.length === 4 ? [0] : times,
        values.length === 4 ? values : smoothCycle(values, 4),
      ),
    );
  }
  return new T.AnimationClip("Walk", stride.duration, tracks);
}
const walk = makeClip();

// Blending two rotations can carry a foot below both end poses. Sample the
// rigid vertices of the soles in the shoe's bind pose once, then evaluate
// only four bone transforms per frame, even when crossing a room at an angle.
export function groundFeet(model: T.Group) {
  const shoes = model.getObjectByName("Shoes") as T.SkinnedMesh | undefined;
  if (!shoes?.isSkinnedMesh) return;
  const rig = shoes.parent!;
  const rest = rig.position.y;
  const { position, skinWeight, skinIndex } = shoes.geometry.attributes;
  const soles = ["Left", "Right"].flatMap((side) =>
    ["Foot", "ToeBase"].map((joint) => ({
      bone: model.getObjectByName("mixamorig" + side + joint),
      points: [] as T.Vector3[],
      contact: new T.Vector3(),
    })),
  );
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) > 0.006 || skinWeight.getX(i) < 0.999) continue;
    const index = skinIndex.getX(i),
      bone = shoes.skeleton.bones[index];
    soles
      .find((sole) => sole.bone === bone)
      ?.points.push(
        new T.Vector3()
          .fromBufferAttribute(position, i)
          .applyMatrix4(shoes.bindMatrix)
          .applyMatrix4(shoes.skeleton.boneInverses[index]),
      );
  }
  if (soles.some((sole) => !sole.points.length)) return;
  const contacts = soles.map((sole) => sole.contact);
  const inverse = new T.Matrix4(),
    local = new T.Matrix4();
  const point = new T.Vector3();
  function lowest() {
    rig.updateWorldMatrix(true, false);
    inverse.copy(rig.matrixWorld).invert();
    let y = Infinity;
    for (const { bone, points, contact } of soles) {
      bone!.updateWorldMatrix(true, false);
      local.multiplyMatrices(inverse, bone!.matrixWorld);
      contact.set(0, 0, 0);
      for (const p of points) {
        point.copy(p).applyMatrix4(local);
        contact.add(point);
        y = Math.min(y, point.y);
      }
      contact.divideScalar(points.length);
    }
    return y;
  }
  // Footwear changes the sole height, even on rigs with the same ankle.
  // All walking paths put the character origin 6 mm above the floor.
  const floor = -0.006 - rest;
  return () => {
    const height = floor - lowest();
    rig.position.y = rest + height;
    // Paired heel and toe centres, with clearance measured from the floor.
    for (const contact of contacts) contact.y += height - floor;
    return contacts;
  };
}

/** Call after establishing the standing pose. Scale both standing actions
 * by (1 - weight) before updating the mixer, then call ground(). */
export function createWalk(model: T.Group, mixer: T.AnimationMixer) {
  const align = groundFeet(model);
  const action = mixer.clipAction(walk).setEffectiveWeight(0).play();
  // Both the host and the escort sample this action by distance.
  action.paused = true;
  action.enabled = false;
  const leg = (side: string) =>
    ["UpLeg", "Leg", "Foot"].map((joint) => ({
      bone: model.getObjectByName("mixamorig" + side + joint)!,
      pose: new T.Quaternion(),
    }));
  const left = leg("Left"),
    right = leg("Right");
  let lifted: ReturnType<typeof leg> | undefined;
  let bend = 0;
  let weight = 0;
  let heading = model.rotation.y;
  let turn = 0;
  let pivot = 0;
  const restore = (leg: typeof left) => {
    for (const { bone, pose } of leg) bone.quaternion.copy(pose);
  };
  function lift(leg: typeof left, flex: number, yaw = 0) {
    const [thigh, knee, foot] = leg;
    for (const { bone, pose } of leg) pose.copy(bone.quaternion);
    // Opposing rotations keep the sole level as the lower leg swings.
    thigh.bone.rotateZ(flex);
    knee.bone.rotateZ(-2 * flex);
    foot.bone.rotateZ(flex);
    if (yaw) {
      // Move the ankle around the same pivot as the shoe. The standing
      // clip puts more weight on the left leg, close to the body's axis.
      const pitch = (leg === left ? -0.05 : 0.16) * yaw;
      thigh.bone.rotateY(-0.085 * yaw).rotateZ(pitch);
      foot.bone
        .rotateZ(-pitch)
        .rotateY(0.085 * yaw)
        .rotateX(-yaw);
    }
  }
  return {
    speed: walkSpeed,
    // Re-seat the soles on level ground when blending out of a climb.
    level: () => align?.(),
    blend(amount: number, metres: number, dt = 0) {
      // Restore the clip's sample before the mixer compares the next frame.
      if (pivot) {
        restore(left);
        restore(right);
      } else if (lifted) restore(lifted);
      const delta = model.rotation.y - heading;
      const angle = Math.atan2(Math.sin(delta), Math.cos(delta));
      heading = model.rotation.y;
      if (amount || !dt || Math.abs(angle) > 1) {
        pivot = turn = 0;
      } else {
        // Trade support about once per radian. Ignore a teleport, a pause,
        // or a tiny turn, and bring both feet to rest as rotation slows.
        turn += angle;
        const speed = Math.abs(angle) / Math.min(dt, 0.16);
        pivot = T.MathUtils.smoothstep(speed, 0.1, 1.7);
        if (!pivot) turn = 0;
      }
      if (amount === 0 || amount > weight) lifted = undefined;
      else if (amount < weight) {
        // A stop can fall anywhere in a stride. Flex the trailing knee as
        // the feet come together, with no extra lift for a narrow stance.
        const spread = Math.sin((2 * Math.PI * metres) / stride.distance);
        lifted = spread > 0 ? left : right;
        bend = 0.23 * Math.abs(spread) * Math.sin(Math.PI * amount);
      }
      weight = T.MathUtils.clamp(amount, 0, 1);
      action.enabled = weight > 0;
      action.setEffectiveWeight(weight);
      // At 52.8% the right foot passes the planted left foot, near idle.
      if (!action.enabled) action.time = 0;
      else
        action.time =
          ((metres / stride.distance + 0.528) % 1) * stride.duration;
    },
    ground() {
      if (lifted) lift(lifted, bend);
      else if (pivot) {
        // The foot carrying the weight turns against the body while the
        // other foot lifts and steps into the new direction.
        // A rounded triangular wave keeps the supporting shoe nearly still
        // through mid-stance, then eases into the change of support.
        const offset =
          (pivot * Math.asin(0.86 * Math.sin(turn * 3))) / (0.86 * 3);
        const shift = pivot * Math.cos(turn * 3);
        lift(left, Math.max(0, shift) * 0.3, offset);
        lift(right, Math.max(0, -shift) * 0.17, -offset);
      }
      return align?.();
    },
  };
}
