import { tourHost } from "../../src/content/en/assistant";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  presentationFor,
  type PresentationId,
} from "../../src/content/en/presentations";
import type { AgeGroupId } from "../../src/domain/material";
import { lessonPlayback } from "./lessonPlayback";
import type { PresentationScene } from "./presentationScene";
import { useCaptions } from "../useCaptions";
import "./presentation.css";

type Props = {
  id: PresentationId;
  age: AgeGroupId;
  present: (
    id: PresentationId,
    signal: AbortSignal,
  ) => Promise<PresentationScene | undefined>;
  narrate: boolean;
  fromTour?: boolean;
  onVoiceChange?: (enabled: boolean) => void;
  onSpeak: (playing: boolean) => void;
  onClose: () => void;
  onTry: () => void;
};

const unavailable =
  "Audio unavailable. The caption contains the full narration.";

function duration(lesson: PresentationScene | undefined, part: number) {
  if (!lesson) return 0;
  if (part === 1) return lesson.split;
  if (part === 2) return lesson.duration - lesson.split;
  return 0;
}

export function Presentation({
  id,
  age,
  present,
  narrate,
  fromTour = false,
  onVoiceChange,
  onSpeak,
  onClose,
  onTry,
}: Props) {
  const panel = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const playback = useRef<ReturnType<typeof lessonPlayback> | null>(null);
  const [lesson, setLesson] = useState<PresentationScene>();
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  // The host and the presenter already introduced the material at the stop.
  // Previous part still gives access to the full standalone introduction.
  const firstPart = fromTour ? 1 : 0;
  const [index, setIndex] = useState(firstPart);
  const [voice, setVoice] = useState(narrate);
  const [audioNotice, setAudioNotice] = useState("");
  const captions = useCaptions("presentation-caption", !voice || !!audioNotice);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const preview = useRef((_: number) => {});
  const { title: name, presenter, steps } = presentationFor(id, age)!;
  const speaker =
    id === "cylinder-blocks" || id === "color-tablets" ? tourHost : presenter;
  const canTry = id !== "nido";
  const step = steps[index];
  const last = index === steps.length - 1;
  const detail = index === 1 || index === 2;
  const nextLabel = [
    `Watch ${presenter}`,
    "Next",
    age === "0-18m" || age === "18m-3y" || age === "3-6y"
      ? "At home"
      : "Reflect",
    fromTour ? "Back to tour" : "Finish",
  ][index];
  const from = index === 2 ? lesson?.split : last ? lesson?.duration : 0;
  const length = duration(lesson, index);
  const voiceLabel = voice
    ? "Mute narration"
    : detail && !playing && !audioNotice
      ? "Enable narration"
      : "Listen to narration";
  const control = playing
    ? "Pause demonstration"
    : progress >= length
      ? "Replay demonstration"
      : "Play demonstration";

  useEffect(() => {
    const dialog = panel.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    const request = new AbortController();
    setError(false);
    const timeout = window.setTimeout(() => {
      request.abort();
      setError(true);
    }, 20000);
    void present(id, request.signal)
      .then((result) => {
        if (request.signal.aborted) return;
        clearTimeout(timeout);
        if (result) setLesson(result);
        else setError(true);
      })
      .catch(() => {
        clearTimeout(timeout);
        if (!request.signal.aborted) setError(true);
      });
    return () => {
      clearTimeout(timeout);
      request.abort();
    };
  }, [present, id, attempt]);
  useLayoutEffect(() => {
    if (!lesson || from === undefined) return;
    const dialog = panel.current!;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    let position = 0;
    const measure = () => {
      const box = dialog.getBoundingClientRect();
      viewport.width =
        box.height >= window.innerHeight - 1 && box.left > 12
          ? box.left
          : window.innerWidth;
      viewport.height =
        viewport.width < window.innerWidth
          ? window.innerHeight
          : Math.max(box.top, 100);
      lesson.seek(from + position, detail, viewport);
    };
    preview.current = (seconds) => {
      position = seconds;
      lesson.seek(from + seconds, detail, viewport);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(dialog);
    window.addEventListener("resize", measure);
    measure();
    title.current?.focus({ preventScroll: true });
    dialog.scrollTo(0, 0);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [lesson, from, index, detail]);

  useEffect(() => {
    if (!lesson) return;
    const track = audio.current!;
    const player = lessonPlayback(track, {
      position(seconds) {
        preview.current(seconds);
        setProgress(seconds);
      },
      running: setPlaying,
      interrupted: () => setVoice(false),
      speaking(active) {
        lesson.narration(active ? track : null);
        onSpeak(active);
      },
      unavailable(blocked) {
        setVoice(false);
        setAudioNotice(
          blocked
            ? "Select Listen to narration to start the audio."
            : unavailable,
        );
      },
    });
    playback.current = player;
    // From a tour, the visitor has already selected “Watch”. Standalone
    // lessons open with a still introduction and wait for that same action.
    player.start(
      import.meta.env.BASE_URL + steps[firstPart].audio,
      duration(lesson, firstPart),
      narrate,
    );
    return () => {
      playback.current = null;
      player.dispose();
    };
  }, [lesson, firstPart, steps, narrate, onSpeak]);

  function change(next: number) {
    setAudioNotice("");
    setIndex(next);
    // Keep play() within a user gesture on browsers that require one.
    playback.current?.start(
      import.meta.env.BASE_URL + steps[next].audio,
      duration(lesson, next),
      voice,
    );
  }

  return (
    <dialog
      className="presentation"
      aria-labelledby="lesson-title"
      ref={panel}
      onCancel={onClose}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <audio ref={audio} preload="none" />
      <button
        className="dismiss"
        aria-label={
          fromTour
            ? "Close presentation and return to tour"
            : "Close presentation"
        }
        onClick={onClose}
      >
        <X />
      </button>
      <small>
        <span id="presentation-speaker">{speaker}</span>
        {name} · {index + 1} of {steps.length}
      </small>
      <h2
        tabIndex={-1}
        ref={title}
        id="lesson-title"
        aria-describedby={
          error || (lesson && captions.visible)
            ? "presentation-speaker presentation-caption"
            : "presentation-speaker"
        }
      >
        {error
          ? "The lesson couldn’t load"
          : lesson
            ? step.title
            : "Preparing the lesson…"}
      </h2>
      {error ? (
        <>
          <p id="presentation-caption">{step.caption}</p>
          <button className="primary" onClick={() => retry(attempt + 1)}>
            Try again
          </button>
          {canTry && <button onClick={onTry}>Explore the material</button>}
        </>
      ) : (
        lesson && (
          <>
            <p id="presentation-caption" hidden={!captions.visible}>
              {step.caption}
            </p>
            {audioNotice && <p role="status">{audioNotice}</p>}
            {detail && (
              <div className="lesson-playback">
                <button
                  aria-label={control}
                  title={control}
                  onClick={() => playback.current?.toggle()}
                >
                  {playing ? (
                    <Pause />
                  ) : progress >= length ? (
                    <RotateCcw />
                  ) : (
                    <Play />
                  )}
                </button>
                <input
                  aria-label="Lesson movement"
                  type="range"
                  min="0"
                  max={length}
                  step="0.05"
                  value={progress}
                  onChange={(event) => {
                    playback.current?.seek(event.currentTarget.valueAsNumber);
                  }}
                />
              </div>
            )}
            <div className="lesson-controls">
              <button
                disabled={!index}
                aria-label="Previous part"
                onClick={() => change(index - 1)}
              >
                <ArrowLeft />
              </button>
              <button
                aria-label={voiceLabel}
                title={voiceLabel}
                onClick={() => {
                  onVoiceChange?.(!voice);
                  setVoice(!voice);
                  setAudioNotice("");
                  playback.current?.setVoice(!voice);
                }}
              >
                {voice ? <Volume2 /> : <VolumeX />}
              </button>
              {captions.button}
              {last && canTry && (
                <button className="lesson-try" onClick={onTry}>
                  Try it
                </button>
              )}
              <button
                className="primary"
                onClick={() => (last ? onClose() : change(index + 1))}
              >
                {nextLabel}
                {last ? <Check /> : <ArrowRight />}
              </button>
            </div>
          </>
        )
      )}
    </dialog>
  );
}
