import * as T from "three";
import recording from "./talk.json";

// Avatar Studio's Talk, frames 286–396 at 15 fps. Retain the calm open-hand
// gesture and soften the quick wrist flick. The other hand remains at rest.
// Each packed key contains the frame number and a quaternion scaled by 10000.
// Both ends return to the same pose so a longer narration can loop cleanly.
const tracks = Object.entries(recording.rotations).map(([name, packed]) => {
  const times: number[] = [];
  const rotations: number[] = [];
  const q = new T.Quaternion();
  for (let i = 0; i < packed.length; i += 5) {
    times.push(packed[i] / 15);
    q.fromArray(packed, i + 1)
      .normalize()
      .toArray(rotations, rotations.length);
  }
  return new T.QuaternionKeyframeTrack(
    "mixamorig" + name + ".quaternion",
    times,
    rotations,
  );
});
const clip = new T.AnimationClip("Talk", recording.duration, tracks);

/** Call before mixer.update. Leave the base actions' weights unchanged so
 * the legs, gaze and facial expression remain entirely under their control. */
export function createTalk(model: T.Group, mixer: T.AnimationMixer) {
  const action = mixer.clipAction(clip, model).setEffectiveWeight(0).play();
  action.enabled = false;
  return {
    blend(weight: number) {
      // Three normalizes overlapping tracks by their combined weight. Keep
      // a little of the idle arm motion even at full speaking intensity.
      const amount = T.MathUtils.clamp(weight, 0, 1) * 0.88;
      action.enabled = amount > 0;
      action.setEffectiveWeight(amount / (1 - amount));
      if (!action.enabled) action.time = 0;
    },
  };
}
