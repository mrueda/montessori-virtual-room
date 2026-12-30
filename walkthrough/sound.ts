import { doorRecordings } from "./school/doorSound";

// Filter the noise source only during footsteps, fabric movements and pouring.
// The first visitor interaction unlocks audio.
export function roomSound(recordings = doorRecordings()) {
  const ctx = new AudioContext();
  const doors = recordings(ctx);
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
  const water = filter(1900, 1.8),
    feet = filter(165, 1.2),
    sole = filter(690, 0.8),
    cloth = filter(3100, 0.7);
  function rustle(
    level: AudioParam,
    peak: number,
    duration: number,
    delay = 0,
  ) {
    const t = ctx.currentTime + delay;
    level.cancelScheduledValues(t);
    level.setValueAtTime(0.0001, t);
    level.exponentialRampToValueAtTime(peak, t + 0.025);
    level.exponentialRampToValueAtTime(0.0001, t + duration);
    level.setValueAtTime(0, t + duration + 0.005);
  }
  let flow = 0;
  const rabbitGain = ctx.createGain();
  rabbitGain.gain.value = 0;
  rabbitGain.connect(ctx.destination);
  let rabbitLevel = 0;
  let loading = false;
  async function startRabbits() {
    loading = true;
    try {
      const response = await fetch(
        import.meta.env.BASE_URL + "audio/rabbits.wav",
      );
      if (!response.ok) throw new Error("Rabbit audio unavailable");
      const clip = await ctx.decodeAudioData(await response.arrayBuffer());
      if (ctx.state === "closed") return;
      const loop = ctx.createBufferSource();
      loop.buffer = clip;
      loop.loop = true;
      loop.connect(rabbitGain);
      loop.start();
    } catch {
      // Allow another attempt on the next visit to the enclosure.
      loading = false;
    }
  }
  return {
    rabbits(level: number) {
      if (level === rabbitLevel) return;
      if (level && !rabbitLevel && !loading) void startRabbits();
      rabbitLevel = level;
      rabbitGain.gain.setTargetAtTime(level * 7, ctx.currentTime, 0.1);
    },
    door: doors.play,
    enable(on: boolean) {
      if (!on) doors.stop();
      if (on && ctx.state !== "running") void ctx.resume().catch(() => {});
      if (!on && ctx.state === "running") void ctx.suspend();
    },
    flow(rate: number) {
      if (rate === flow) return;
      flow = rate;
      water.setTargetAtTime(rate * 0.068, ctx.currentTime, 0.065);
    },
    step() {
      // Soft heel contact followed by the sole, with a little variation.
      if (ctx.state !== "running") return;
      const force = 0.9 + Math.random() * 0.2;
      rustle(feet, 0.105 * force, 0.16);
      rustle(sole, 0.016 * force, 0.115, 0.063);
    },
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
    dispose() {
      doors.stop();
      void ctx.close();
    },
  };
}
