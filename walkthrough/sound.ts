// One looping noise source drives the room, water and short movement sounds.
// Create it only after the visitor explicitly turns on sound.
export function roomSound() {
  const ctx = new AudioContext();
  const noise = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noise.buffer = buffer;
  noise.loop = true;
  noise.start();
  function filter(frequency: number, q: number) {
    const band = ctx.createBiquadFilter(),
      level = ctx.createGain();
    band.type = "bandpass";
    band.frequency.value = frequency;
    band.Q.value = q;
    level.gain.value = 0;
    noise.connect(band).connect(level).connect(ctx.destination);
    return level.gain;
  }
  const breeze = filter(420, 0.72),
    water = filter(1900, 1.8),
    feet = filter(165, 1.2),
    cloth = filter(3100, 0.7);
  const wind = ctx.createOscillator(),
    variation = ctx.createGain();
  wind.frequency.value = 0.11;
  variation.gain.value = 0.004;
  wind.connect(variation).connect(breeze);
  wind.start();
  breeze.value = 0.014;
  function rustle(level: AudioParam, peak: number, duration: number) {
    const t = ctx.currentTime;
    level.cancelScheduledValues(t);
    level.setValueAtTime(0.0001, t);
    level.exponentialRampToValueAtTime(peak, t + 0.025);
    level.exponentialRampToValueAtTime(0.0001, t + duration);
  }
  let flow = 0;
  return {
    enable(on: boolean) {
      if (on) void ctx.resume();
      else void ctx.suspend();
    },
    flow(rate: number) {
      if (rate === flow) return;
      flow = rate;
      water.setTargetAtTime(rate * 0.068, ctx.currentTime, 0.065);
    },
    step: () => rustle(feet, 0.095, 0.23),
    fabric: () => rustle(cloth, 0.03, 0.19),
    wood(size: number) {
      const time = ctx.currentTime;
      for (const [factor, gain] of [
        [1, 0.065],
        [2.12, 0.025],
        [3.3, 0.014],
      ]) {
        const o = ctx.createOscillator(),
          amp = ctx.createGain();
        o.frequency.value = (546 - size * 31) * factor;
        amp.gain.setValueAtTime(0.0001, time);
        amp.gain.exponentialRampToValueAtTime(gain, time + 0.005);
        amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
        o.connect(amp).connect(ctx.destination);
        o.start(time);
        o.stop(time + 0.14);
      }
    },
    dispose: () => void ctx.close(),
  };
}
