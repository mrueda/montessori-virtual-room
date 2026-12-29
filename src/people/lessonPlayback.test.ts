import { afterEach, expect, test, vi } from "vitest";
import { lessonPlayback } from "../../walkthrough/people/lessonPlayback";

// Keep the media clock independent of elapsed time so a stalled download
// really does stop the hand motion in these tests.
function lesson() {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal(
    "document",
    Object.assign(new EventTarget(), { hidden: false }),
  );
  vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) =>
    setTimeout(() => draw(performance.now()), 16),
  );
  vi.stubGlobal("cancelAnimationFrame", clearTimeout);
  const clip = Object.assign(new EventTarget(), {
    src: "",
    currentTime: 0,
    duration: 4,
    paused: true,
    ended: false,
    error: false,
    getAttribute: () => clip.src,
    pause: () => {
      clip.paused = true;
    },
    play: vi.fn(() => {
      clip.paused = false;
      return Promise.resolve();
    }),
    removeAttribute: () => {
      clip.src = "";
    },
    load: vi.fn(),
  });
  const status = { time: 0, running: false, speaking: false };
  const unavailable = vi.fn();
  const player = lessonPlayback(clip as unknown as HTMLAudioElement, {
    position: (s) => (status.time = s),
    running: (active) => (status.running = active),
    speaking: (active) => (status.speaking = active),
    unavailable,
  });
  const emit = (event: string) => clip.dispatchEvent(new Event(event));
  return { player, clip, emit, status, unavailable };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("the hands follow buffered audio, pause on seek and resume with the voice", () => {
  const { player, clip, emit, status } = lesson();
  player.start("first.mp3", 10, true);
  vi.advanceTimersByTime(600);
  expect(status.time).toBe(0);
  emit("playing");
  clip.currentTime = 1.25;
  vi.advanceTimersByTime(64);
  emit("waiting");
  vi.advanceTimersByTime(1000);
  expect(status).toEqual({ time: 1.25, running: true, speaking: false });
  player.seek(2.5);
  emit("playing");
  expect(clip.paused).toBe(true);
  expect(status).toEqual({ time: 2.5, running: false, speaking: false });
  player.toggle();
  expect(clip.currentTime).toBe(2.5);
  emit("playing");
  expect(status.speaking).toBe(true);
  Object.assign(document, { hidden: true });
  document.dispatchEvent(new Event("visibilitychange"));
  vi.advanceTimersByTime(2000);
  expect(clip.paused).toBe(true);
  expect(status).toEqual({ time: 2.5, running: false, speaking: false });
});

test("muting continues the motion, and the hands finish after the shorter voice", () => {
  const { player, clip, emit, status } = lesson();
  player.start("first.mp3", 10, true);
  player.setVoice(false);
  vi.advanceTimersByTime(1024);
  expect(clip.paused).toBe(true);
  expect(status.time).toBeCloseTo(1.024);
  player.setVoice(true);
  expect(clip.currentTime).toBe(status.time);
  clip.ended = true;
  clip.currentTime = clip.duration;
  emit("ended");
  vi.advanceTimersByTime(1024);
  expect(status.time).toBeCloseTo(5.024);
  player.toggle();
  player.toggle();
  expect(clip.play).toHaveBeenCalledTimes(2);
  vi.advanceTimersByTime(6000);
  expect(status).toEqual({ time: 10, running: false, speaking: false });
});

test("a stale play rejection cannot silence a new step, and an error falls back to motion", async () => {
  const { player, clip, emit, status, unavailable } = lesson();
  clip.play.mockRejectedValueOnce(new Error("superseded"));
  player.start("first.mp3", 10, true);
  player.start("second.mp3", 8, true);
  emit("playing");
  await Promise.resolve();
  expect(unavailable).not.toHaveBeenCalled();
  expect(status.speaking).toBe(true);
  clip.error = true;
  emit("error");
  vi.advanceTimersByTime(1024);
  expect(unavailable).toHaveBeenCalledWith(false);
  expect(status.time).toBeCloseTo(1.024);
  expect(clip.paused).toBe(true);
  player.dispose();
  expect(vi.getTimerCount()).toBe(0);
});

test("a stalled recording falls back without jumping over the waiting time", () => {
  const { player, clip, emit, status, unavailable } = lesson();
  player.start("first.mp3", 10, true);
  emit("playing");
  clip.currentTime = 0.75;
  emit("waiting");
  vi.advanceTimersByTime(8000);
  expect(unavailable).toHaveBeenCalledOnce();
  expect(clip.paused).toBe(true);
  expect(status.time).toBeCloseTo(1.75, 1);
});

test("denied autoplay waits for a gesture before starting the guide and hands together", async () => {
  const { player, clip, emit, status, unavailable } = lesson();
  clip.play.mockRejectedValueOnce(
    new DOMException("gesture required", "NotAllowedError"),
  );
  player.start("first.mp3", 10, true);
  await Promise.resolve();
  vi.advanceTimersByTime(600);
  expect(unavailable).toHaveBeenCalledWith(true);
  expect(status).toEqual({ time: 0, running: false, speaking: false });
  player.setVoice(true);
  emit("playing");
  clip.currentTime = 0.4;
  vi.advanceTimersByTime(64);
  expect(status).toEqual({ time: 0.4, running: true, speaking: true });
});

test("enabling a recording for the first time in the silent tail never rewinds the hands", () => {
  const { player, clip, emit, status } = lesson();
  player.start("first.mp3", 10, false);
  player.seek(6);
  player.toggle();
  clip.duration = NaN;
  player.setVoice(true);
  clip.currentTime = clip.duration = 4;
  clip.ended = true;
  emit("ended");
  vi.advanceTimersByTime(64);
  expect(status.time).toBeGreaterThan(6);
});
