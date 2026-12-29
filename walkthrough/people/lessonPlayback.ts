// Each close-up starts at zero. The recording is the clock until it finishes,
// then the guide continues the remaining movements in silence at normal speed.
type Events = {
  position: (seconds: number) => void;
  running: (active: boolean) => void;
  speaking: (active: boolean) => void;
  unavailable: (blocked: boolean) => void;
  interrupted?: () => void;
};

export function lessonPlayback(track: HTMLAudioElement, events: Events) {
  let length = 0;
  let source = "";
  let voice = false;
  let running = false;
  let voiced = false;
  let position = 0;
  let previous = 0;
  let frame = 0;
  let timeout = 0;
  let request = 0;
  let blocked = false;

  function move(time: number) {
    position = Math.min(length, Math.max(0, time));
    events.position(position);
  }

  function silence() {
    request++;
    window.clearTimeout(timeout);
    voiced = false;
    track.pause();
    events.speaking(false);
    previous = performance.now();
  }

  // When voice is enabled late, a new track can finish seeking at a time
  // earlier than the hands. Only an explicit seek can rewind the lesson.
  function sync() {
    if (voiced && length && !track.seeking && track.currentTime > position)
      move(track.currentTime);
  }

  function pause() {
    sync();
    silence();
    running = false;
    cancelAnimationFrame(frame);
    events.running(false);
  }

  function draw(now: number) {
    if (!running) return;
    if (now - previous >= 32) {
      if (!voiced) move(position + (now - previous) / 1000);
      else sync();
      previous = now;
      if (position >= length) {
        pause();
        return;
      }
    }
    frame = requestAnimationFrame(draw);
  }

  function unavailable(denied = false) {
    if (!voiced) return;
    blocked = denied;
    if (blocked) pause();
    else silence();
    voice = false;
    events.unavailable(blocked);
  }

  function buffering() {
    if (!voiced) return;
    events.speaking(false);
    window.clearTimeout(timeout);
    timeout = window.setTimeout(unavailable, 7000);
  }

  function speaking() {
    if (!voiced || track.paused) return;
    window.clearTimeout(timeout);
    events.speaking(true);
  }

  function finished() {
    if (!voiced || !track.ended) return;
    sync();
    silence();
  }

  function suspend() {
    if (!length && voice) {
      voice = false;
      events.interrupted?.();
    }
    pause();
  }

  function interrupted() {
    // A phone call or the system media controls can also pause an audio tag.
    if (voiced && track.paused && !track.ended && !track.error) suspend();
  }

  function failed() {
    if (track.error) unavailable();
  }

  function listen() {
    if (track.getAttribute("src") !== source || track.error) track.src = source;
    // play() from the end of a clip would restart it during the silent tail.
    if (position >= track.duration) return;
    if (track.currentTime !== position) track.currentTime = position;
    const token = ++request;
    voiced = true;
    buffering();
    void track.play().catch((error) => {
      if (request === token) unavailable(error?.name === "NotAllowedError");
    });
  }

  function play() {
    if (running) return;
    if (document.hidden) return suspend();
    blocked = false;
    if (length) {
      if (position >= length) move(0);
      running = true;
      events.running(true);
      previous = performance.now();
      frame = requestAnimationFrame(draw);
    }
    if (voice) listen();
  }

  function hide() {
    if (document.hidden) suspend();
  }

  const handlers = {
    playing: speaking,
    waiting: buffering,
    ended: finished,
    pause: interrupted,
    error: failed,
  };
  for (const [event, handler] of Object.entries(handlers))
    track.addEventListener(event, handler);
  document.addEventListener("visibilitychange", hide);
  return {
    start(url: string, duration: number, enabled: boolean) {
      pause();
      source = url;
      length = duration;
      voice = enabled;
      move(0);
      play();
    },
    toggle() {
      if (running) pause();
      else play();
    },
    seek(seconds: number) {
      pause();
      blocked = false;
      move(seconds);
      if (
        track.getAttribute("src") === source &&
        Number.isFinite(track.duration)
      )
        track.currentTime = Math.min(position, track.duration);
    },
    setVoice(enabled: boolean) {
      voice = enabled;
      if (!enabled) silence();
      else if (blocked) play();
      else if (running || !length) listen();
    },
    dispose() {
      document.removeEventListener("visibilitychange", hide);
      for (const [event, handler] of Object.entries(handlers))
        track.removeEventListener(event, handler);
      cancelAnimationFrame(frame);
      silence();
      track.removeAttribute("src");
      track.load();
    },
  };
}
