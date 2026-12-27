import {
  expected,
  initialState,
  isComplete,
  keys,
  message,
  tunes,
  press,
  type Note,
  type State,
} from "./model";
import { instrument } from "./sound";

// Both views operate the same piano. Each demonstration has its own clock
// and leaves the learner's position and their reference tone intact.
export function performanceSession(refresh: () => void, tuneIndex = 0) {
  const audio = instrument();
  let state = initialState(tunes[tuneIndex]);
  let down: Note | undefined;
  let playback: "demo" | "listen" | undefined;
  let motion:
    { step: number; count: number; start: number; end: number } | undefined;
  let releaseTimer = 0,
    stepTimer = 0;
  let unavailable = false;
  function enable() {
    unavailable = !audio.enable();
  }
  function stop() {
    window.clearTimeout(releaseTimer);
    window.clearTimeout(stepTimer);
    playback = undefined;
    motion = undefined;
    down = undefined;
    audio.damp();
  }
  function sound(note: Note, show = true, held = 210) {
    audio.play(note);
    window.clearTimeout(releaseTimer);
    down = show ? note : undefined;
    if (show)
      releaseTimer = window.setTimeout(() => {
        down = undefined;
        refresh();
      }, held);
    refresh();
  }
  function play(note: Note) {
    if (playback === "demo") return;
    if (playback) stop();
    enable();
    state = press(state, note);
    sound(note);
  }
  function start(kind: "demo" | "listen") {
    stop();
    // A linked 3D preview can open on its own. In that case the guide
    // demonstrates silently until this tab has received a user gesture.
    if (kind === "listen" || navigator.userActivation?.isActive) enable();
    playback = kind;
    function next(step: number) {
      const start = performance.now();
      const { notes, period, lengths } = state.tune;
      const last = step === notes.length;
      const unit = kind === "demo" ? Math.max(470, period * 1.52) : period;
      const length = unit * (lengths[step - 1] ?? 1);
      const duration =
        step === 0
          ? 1150
          : last
            ? Math.max(length, kind === "demo" ? 1720 : 1150)
            : length;
      motion = { step, count: notes.length, start, end: start + duration };
      if (step) sound(notes[step - 1], true, Math.min(length * 0.69, 535));
      else refresh();
      stepTimer = window.setTimeout(() => {
        if (last || document.hidden) {
          stop();
          refresh();
        } else next(step + 1);
      }, duration);
    }
    next(kind === "listen" ? 1 : 0);
  }
  function demo() {
    if (playback === "demo") {
      stop();
      refresh();
    } else start("demo");
  }
  function replace(next: State) {
    stop();
    state = next;
    refresh();
  }
  function reset() {
    replace(initialState(state.tune));
  }
  function match() {
    stop();
    const possible = keys.filter(
      (key) => !key.sharp && key.note !== state.target,
    );
    const target = possible[Math.floor(Math.random() * possible.length)].note;
    state = { tune: state.tune, mode: "match", step: 0, target };
    enable();
    sound(target, false);
  }
  function controls() {
    if (playback === "demo") return [];
    if (playback)
      return [
        {
          label: "Stop playing",
          run: () => {
            stop();
            refresh();
          },
        },
      ];
    const buttons = [
      { label: "Play " + state.tune.title, run: () => start("listen") },
    ];
    if (state.mode !== "practice" || isComplete(state))
      buttons.push({ label: "Practice", run: reset });
    if (state.mode !== "free")
      buttons.push({
        label: "Free play",
        run: () => replace({ tune: state.tune, mode: "free", step: 0 }),
      });
    if (state.mode !== "match")
      buttons.push({ label: "Match a tone", run: match });
    else if (isComplete(state)) buttons.push({ label: "New tone", run: match });
    else
      buttons.push({
        label: "Replay tone",
        run: () => {
          enable();
          sound(state.target!, false);
        },
      });
    return buttons;
  }
  function view(check: boolean) {
    const demo = playback === "demo";
    const step = motion?.step ?? state.step;
    const hint =
      !motion && (check || state.mode === "practice") && !isComplete(state)
        ? expected(state)
        : undefined;
    const status = unavailable
      ? "Audio is unavailable. Follow the highlighted keys."
      : playback
        ? state.tune.title +
          " · " +
          (demo ? "Follow the moving keys." : "Listen to the opening phrase.")
        : message(state, check);
    const active = motion ? Math.max(0, step - 1) : step;
    const { notes, line } = state.tune;
    const begin = Math.floor(Math.min(active, notes.length - 1) / line) * line;
    return {
      tune: state.tune,
      selected: tunes.indexOf(state.tune),
      active: active - begin,
      phrase: notes.slice(begin, begin + line),
      down,
      hint,
      step,
      demo,
      status,
      playing: !!playback,
      phraseVisible: !!playback || state.mode === "practice",
      complete: !playback && isComplete(state),
      buttons: controls(),
    };
  }
  function onKey(e: KeyboardEvent) {
    if (
      e.repeat ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.defaultPrevented ||
      e.isComposing
    )
      return;
    if (
      e.target instanceof HTMLElement &&
      (e.target.isContentEditable || e.target.matches("input,textarea,select"))
    )
      return;
    if (document.querySelector("dialog[open]:not(.piano)")) return;
    const key = keys.find((k) => k.shortcut === e.key.toUpperCase());
    if (key) {
      e.preventDefault();
      play(key.note);
    }
  }
  function hidden() {
    if (document.hidden) {
      stop();
      refresh();
    }
  }
  function bind() {
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", hidden);
  }
  function dispose() {
    window.removeEventListener("keydown", onKey);
    document.removeEventListener("visibilitychange", hidden);
    stop();
    audio.dispose();
  }
  return {
    view,
    bind,
    play,
    demo,
    reset,
    choose(index: number) {
      if (tunes[index]) replace(initialState(tunes[index]));
    },
    get tune() {
      return state.tune;
    },
    dispose,
    get motion() {
      return playback === "demo" ? motion : undefined;
    },
  };
}
