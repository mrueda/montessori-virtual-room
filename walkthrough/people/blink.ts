import { MathUtils } from "three";

/** One clock per face. Pass elapsed seconds from the pose being rendered. */
export function createBlink(phaseSeconds: number) {
  const first = 1.75 + 0.68 * Math.sin(phaseSeconds * 2.13);
  let previous: number | undefined;
  let peak = 0;
  let count = 0;
  let amount = 0;

  return (time: number) => {
    if (time === previous) return amount;
    // A seek or a suspended tab should resume with open eyes, without
    // replaying missed blinks or holding a partially closed pose.
    if (previous === undefined || time < previous || time - previous > 0.5) {
      peak = time + first;
      count = 0;
    }
    const crossed = previous !== undefined && previous < peak;
    previous = time;
    const t = time - peak;
    if (t < 0) {
      amount = MathUtils.smoothstep(t, -0.095, 0);
    } else if (crossed || t <= 0.055) {
      // A slow frame can cross the entire blink. Show the closed pose
      // once, then at least one partially open frame on the way back.
      amount = 1;
    } else {
      const release = 1 - MathUtils.smoothstep(t, 0.055, 0.23);
      amount = amount === 1 ? Math.max(0.3, release) : release;
      if (amount === 0) {
        // Vary the interval without a shared random generator or any
        // dependence on how often this character was drawn.
        count++;
        peak +=
          3.35 +
          0.8 * Math.sin(phaseSeconds + count * 1.67) +
          0.48 * Math.sin(phaseSeconds * 2.17 + count * 0.89);
      }
    }
    return amount;
  };
}
