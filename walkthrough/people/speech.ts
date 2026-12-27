import * as T from "three";
import envelopes from "../../src/content/en/speech.json";

const tracks: Record<string, string> = envelopes;
const silence = { open: 0, bright: 0, emphasis: 0, active: false };
export type Speech = typeof silence;

// Each pair of hexadecimal digits is one 40 ms frame of the recording.
// Sample the media clock so pausing, seeking and speed changes stay in sync.
export function speechCues(audio?: HTMLAudioElement | null): Speech {
  if (
    !audio ||
    audio.paused ||
    audio.ended ||
    audio.muted ||
    audio.volume === 0
  )
    return silence;
  const path = (audio.currentSrc || audio.src).split(/[?#]/, 1)[0];
  const samples =
    tracks[
      (path.includes("/audio/tours/") ? "tour-" : "") +
        path.slice(path.lastIndexOf("/") + 1)
    ];
  const frame = audio.currentTime * 25;
  if (
    typeof samples !== "string" ||
    !(frame >= 0 && frame * 2 < samples.length)
  )
    return silence;
  const i = Math.floor(frame);
  function sample(offset = 0, channel = 0) {
    const j = (i + offset) * 2 + channel;
    return (
      T.MathUtils.lerp(
        parseInt(samples[j] ?? "0", 16),
        parseInt(samples[j + 2] ?? "0", 16),
        frame - i,
      ) / 15
    );
  }
  const open = sample() * 0.72 + (sample(-1) + sample(1)) * 0.14;
  // The face registers a phrase over hundreds of milliseconds. Eyebrows
  // should not pulse at the frequency of individual syllables.
  let phrase = 0;
  for (let n = -5; n <= 5; n++) phrase += (sample(n) * (6 - Math.abs(n))) / 36;
  return {
    open,
    bright: sample(0, 1),
    emphasis: T.MathUtils.smoothstep(phrase, 0.18, 0.78),
    active: true,
  };
}

// The recording drives jaw, lip rounding and cheek movements. Keep the
// classroom guide's blinks and gaze independent of individual speech sounds.
export function speechFace(root: T.Group) {
  const channels: { w: number[]; keys: Record<string, number> }[] = [];
  root.traverse((part) => {
    if (!(part instanceof T.Mesh)) return;
    const keys = part.morphTargetDictionary;
    const w = part.morphTargetInfluences;
    if (w && keys && keys.jawOpen !== undefined) channels.push({ w, keys });
  });
  let wasSpeaking = false;
  return ({ open, bright, emphasis, active }: Speech) => {
    if (!active && !wasSpeaking) return;
    wasSpeaking = active;
    const round = (1 - bright) * open;
    for (const { w, keys: k } of channels) {
      w[k.jawOpen] = open * (0.46 - 0.18 * bright);
      if (k.mouthPucker !== undefined) {
        w[k.mouthPucker] = round * 0.52;
        w[k.mouthFunnel] = round * 0.29;
        w[k.mouthStretch] = open * bright * 0.4;
      }
      w[k.browInnerUp] = 0.06 + 0.29 * emphasis;
      w[k.browOuterUpLeft] = 0.22 * emphasis;
      w[k.browOuterUpRight] = 0.16 * emphasis;
      const smile = 0.56 - 0.3 * round + 0.09 * emphasis;
      w[k.mouthSmileLeft] = smile;
      w[k.mouthSmileRight] = smile * 0.95;
      w[k.cheekSquintLeft] = w[k.cheekSquintRight] = smile * 0.24;
    }
  };
}
