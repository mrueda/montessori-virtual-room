import { MathUtils } from "three";

/** Use visible frame time in seconds, independent of body or audio playback. */
export function createBlink(phaseSeconds: number) {
  const first = 1.23 + 0.59 * Math.sin(phaseSeconds * 1.73);
  let previous: number | undefined;
  let peak = 0;
  let count = 0;
  let amount = 0;
  let hold = 0.15;

  return (time: number) => {
    if (time === previous) return amount;
    // A seek or a suspended tab should resume with open eyes, without
    // replaying missed blinks or holding a partially closed pose.
    if (previous === undefined || time < previous || time - previous > 1.5) {
      peak = time + first;
      count = 0;
      hold = 0.15;
    }
    const crossed = previous !== undefined && previous < peak;
    previous = time;
    const t = time - peak;
    if (t < 0) {
      amount = MathUtils.smoothstep(t, -0.105, 0);
    } else if (crossed || t <= hold) {
      // A slow frame can cross the entire blink. Show the closed pose
      // once, then at least one partially open frame on the way back.
      amount = 1;
    } else {
      const release = 1 - MathUtils.smoothstep(t, hold, hold + 0.185);
      amount = amount === 1 ? Math.max(0.52, release) : release;
      if (amount === 0) {
        // Vary the interval without a shared random generator or any
        // dependence on how often this character was drawn.
        count++;
        hold = 0.139 + 0.02 * Math.sin(count * 1.44 + phaseSeconds);
        peak +=
          2.81 +
          0.76 * Math.sin(phaseSeconds + count * 1.67) +
          0.45 * Math.sin(phaseSeconds * 2.17 + count * 0.89);
      }
    }
    return amount;
  };
}
