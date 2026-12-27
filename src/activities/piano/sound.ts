import { keyFor, type Note } from "./model";

// Model the struck strings locally. Slightly detuned unisons beat together,
// and stiff strings have partials just above whole multiples. The upper
// partials fade sooner than the fundamental, as in a felt hammer strike.
export function strike(frequency: number, sampleRate: number) {
  const data = new Float32Array(Math.round(sampleRate * 2.7));
  const strength = [
    1, 0.7, 0.41, 0.275, 0.145, 0.116, 0.037, 0.014, 0.042, 0.043, 0.023, 0.024,
    0.021, 0.015, 0.013,
  ];
  const stiffness = 0.00034 * (frequency / 440) ** 1.17;
  for (let k = 1; k <= strength.length; k++) {
    const pitch =
      k * frequency * Math.sqrt((1 + stiffness * k * k) / (1 + stiffness));
    if (pitch >= sampleRate * 0.47) break;
    const decay = Math.exp(-(1 + 0.31 * k + 0.079 * k * k) / sampleRate);
    for (const offset of [-0.8, 0, 0.96]) {
      // Second-order resonator. A recurrence avoids calling sin for
      // every sample and lets us cache all 13 keys on small devices.
      const phase = (2 * Math.PI * (pitch + k * offset)) / sampleRate;
      const a = 2 * decay * Math.cos(phase),
        b = decay * decay;
      const angle = 3.1 * Math.sin(2.4 * k);
      const volume = strength[k - 1] * (offset === 0 ? 0.107 : 0.058);
      let previous = Math.sin(angle - phase) * volume,
        y = Math.sin(angle) * volume;
      const length = Math.min(data.length, Math.round(-7 / Math.log(decay)));
      const transientRate = Math.exp(-14 / sampleRate);
      let transient = k > 2 ? 0.9 : 0.2;
      for (let i = 0; i < length; i++) {
        data[i] += y * (0.77 + transient);
        transient *= transientRate;
        const next = a * y - b * previous;
        previous = y;
        y = next;
      }
    }
  }
  // Hammer contact, a short sympathetic soundboard resonance and
  // a soft damper. Tiny early reflections give the instrument depth.
  const echoes = [0.0091, 0.0157, 0.0319].map((t) =>
    Math.round(t * sampleRate),
  );
  let seed = 3514,
    felt = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / sampleRate;
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    felt = 0.47 * felt + (0.53 * seed) / 2147483648;
    const wood =
      t < 0.18
        ? (0.107 * Math.sin(t * 2 * Math.PI * 181) +
            0.11 * Math.sin(t * 2 * Math.PI * 114) +
            0.22 * felt) *
          Math.exp(-t * 85)
        : 0;
    data[i] =
      (data[i] + wood) *
      Math.min(1, t / 0.0036) *
      Math.min(1, (data.length - i) / (0.22 * sampleRate));
    for (const delay of echoes)
      if (i >= delay) data[i] += 0.056 * data[i - delay];
  }
  return data;
}

export function instrument() {
  let context: AudioContext | undefined;
  const samples = new Map<Note, AudioBuffer>();
  let sounding: GainNode | undefined;
  function enable() {
    if (typeof AudioContext === "undefined") return false;
    try {
      context ??= new AudioContext({ latencyHint: "interactive" });
      if (context.state === "suspended") void context.resume().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }
  function damp() {
    if (context && sounding) {
      sounding.gain.setTargetAtTime(0, context.currentTime, 0.065);
      sounding = undefined;
    }
  }
  return {
    enable,
    play(note: Note) {
      if (!context || context.state === "closed") return;
      damp();
      if (!samples.has(note)) {
        const rate = 24000;
        const data = strike(keyFor(note).frequency, rate);
        const buffer = context.createBuffer(1, data.length, rate);
        buffer.getChannelData(0).set(data);
        samples.set(note, buffer);
      }
      const source = context.createBufferSource();
      source.buffer = samples.get(note)!;
      sounding = context.createGain();
      source.connect(sounding).connect(context.destination);
      source.start();
    },
    damp,
    dispose() {
      samples.clear();
      if (context) void context.close().catch(() => {});
      context = undefined;
      sounding = undefined;
    },
  };
}
