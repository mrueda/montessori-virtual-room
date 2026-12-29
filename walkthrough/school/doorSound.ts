import type { PointId } from "../architecture";

type Cue = "handle" | "hinge" | "return" | "close";
export type PlayDoor = (cue: Cue, front: boolean, side: number) => void;

// One tracker per physical crossing. Thresholds anticipate the small lead-in
// on each recording. Sampling the same pose twice never plays it twice.
export function doorMotionSound(
  id: PointId,
  side: number,
  open: boolean,
  play?: PlayDoor,
) {
  const front = id === "front-door" || id === "front-exit";
  let angle = open ? 1.48 : 0;
  let pressed = false;
  return (swing: number, press: number, audible = true) => {
    const next = Math.abs(swing);
    const down = press >= 0.3;
    let cue: Cue | undefined;
    // If rendering skipped several thresholds, use just the latest one.
    if (angle > 0.055 && next <= 0.055) cue = "close";
    else if (angle >= 1.31 && next < 1.31) cue = "hinge";
    else if (pressed && !down && next > 0.15) cue = "return";
    else if (angle < 0.012 && next >= 0.012) cue = "hinge";
    else if (!pressed && down) cue = "handle";
    angle = next;
    pressed = down;
    if (cue && audible) play?.(cue, front, front ? 0 : Math.sign(side));
  };
}

const levels = {
  handle: 0.17,
  hinge: 0.054,
  return: 0.042,
  close: 0.098,
  entrance: 0.14,
};
type Clip = keyof typeof levels;

// Fetch once per school, as low-priority assets. Only decode after the
// visitor unlocks Web Audio. A missing file never delays a crossing.
export function doorRecordings() {
  const files = (Object.keys(levels) as Clip[]).map(async (id) => {
    const response = await fetch(
      import.meta.env.BASE_URL + "audio/doors/" + id + ".mp3",
      { priority: "low" },
    ).catch(() => undefined);
    const data = response?.ok
      ? await response.arrayBuffer().catch(() => undefined)
      : undefined;
    return { id, data };
  });
  return (ctx: AudioContext) => {
    const buffers = new Map<Clip, AudioBuffer>();
    const playing = new Set<AudioBufferSourceNode>();
    for (const file of files) {
      void file
        .then(async ({ id, data }) => {
          if (data && ctx.state !== "closed")
            buffers.set(id, await ctx.decodeAudioData(data));
        })
        .catch(() => {});
    }
    const play: PlayDoor = (cue, front, side) => {
      if (ctx.state !== "running") return;
      const id = front && cue === "close" ? "entrance" : cue;
      const buffer = buffers.get(id);
      if (!buffer) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value =
        (front ? 0.91 : 1) * (0.97 + Math.random() * 0.06);
      const volume = ctx.createGain();
      volume.gain.value = levels[id];
      source.connect(volume);
      if (side && ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = side * 0.23;
        volume.connect(pan).connect(ctx.destination);
      } else volume.connect(ctx.destination);
      playing.add(source);
      source.onended = () => playing.delete(source);
      source.start();
    };
    return {
      play,
      stop() {
        for (const sound of playing) sound.stop();
        playing.clear();
      },
    };
  };
}
