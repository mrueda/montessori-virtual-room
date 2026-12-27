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
import { useEffect, useRef, useState } from "react";
import {
  presentations,
  type PresentationId,
} from "../../src/content/en/presentations";
import type { PresentationScene } from "./presentationScene";
import { useCaptions } from "../useCaptions";
import "./presentation.css";

type Props = {
  id: PresentationId;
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

export function Presentation({
  id,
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
  const playback = useRef(0);
  const [lesson, setLesson] = useState<PresentationScene>();
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  // Olivia and the presenter already introduced the material at the stop.
  // Previous part still gives access to the full standalone introduction.
  const firstPart = fromTour ? 1 : 0;
  const [index, setIndex] = useState(firstPart);
  const [voice, setVoice] = useState(narrate);
  const [audioNotice, setAudioNotice] = useState("");
  const captions = useCaptions("presentation-caption", !voice || !!audioNotice);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const lessonTime = useRef(0);
  const { title: name, age, presenter, steps } = presentations[id];
  const speaker =
    id === "cylinder-blocks" || id === "color-tablets" ? "Olivia" : presenter;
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
  const split = lesson?.split ?? 0;
  const from = index === 2 ? split : last ? (lesson?.duration ?? 0) : 0;
  const length =
    detail && lesson ? (index === 1 ? split : lesson.duration - split) : 0;
  const seek = useRef((_: number) => {});
  useEffect(() => {
    const dialog = panel.current!;
    const track = audio.current!;
    dialog.showModal();
    const hide = () => {
      if (document.hidden) {
        playback.current++;
        if (!track.paused) setVoice(false);
        track.pause();
        setPlaying(false);
      }
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      playback.current++;
      track.pause();
      track.removeAttribute("src");
      track.load();
      onSpeak(false);
      dialog.close();
    };
  }, [onSpeak]);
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
  useEffect(() => {
    if (!lesson) return;
    const dialog = panel.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const viewport = { width: window.innerWidth, height: window.innerHeight };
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
      lesson.seek(from + lessonTime.current, detail, viewport);
    };
    seek.current = (time) => {
      lessonTime.current = time;
      lesson.seek(from + time, detail, viewport);
      setProgress(time);
    };
    lessonTime.current = 0;
    setProgress(0);
    setPlaying(detail && !motion.matches && !document.hidden);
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
    if (!playing || !length) return;
    let frame = 0,
      previous = performance.now();
    function draw(now: number) {
      const seconds = Math.min(
        length,
        lessonTime.current + Math.max(0, now - previous) / 1000,
      );
      if (now - previous >= 32 || seconds === length) {
        seek.current(seconds);
        previous = now;
      }
      if (seconds === length) setPlaying(false);
      else frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [playing, length, index]);

  function stopSpeaking() {
    playback.current++;
    audio.current?.pause();
    lesson?.narration(null);
    onSpeak(false);
  }
  function speak(next: number) {
    const track = audio.current!;
    const request = ++playback.current;
    setAudioNotice("");
    setVoice(true);
    track.src = import.meta.env.BASE_URL + steps[next].audio;
    void track.play().catch((reason) => {
      // Changing parts or muting can cancel a pending play request.
      if (request !== playback.current || audio.current !== track) return;
      stopSpeaking();
      setVoice(false);
      setAudioNotice(
        reason?.name === "NotAllowedError"
          ? "Select Listen to narration to start the audio."
          : unavailable,
      );
    });
  }
  useEffect(() => {
    if (!lesson) return;
    const track = audio.current!;
    if (narrate && !document.hidden) speak(firstPart);
    else setVoice(false);
    lesson.narration(track.paused ? null : track);
    return () => {
      playback.current++;
      track.pause();
      lesson.narration(null);
    };
  }, [lesson, narrate, firstPart]);
  const change = (next: number) => {
    stopSpeaking();
    setAudioNotice("");
    setPlaying(false);
    setIndex(next);
    // Keep play() within a user gesture on browsers that require one.
    if (voice) speak(next);
  };
  return (
    <dialog
      className="presentation"
      aria-labelledby="lesson-title"
      ref={panel}
      onCancel={onClose}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <audio
        ref={audio}
        preload="none"
        onPlay={({ currentTarget }) => {
          if (currentTarget.paused) return;
          lesson?.narration(currentTarget);
          onSpeak(true);
        }}
        onPause={({ currentTarget }) => {
          if (!currentTarget.paused) return;
          lesson?.narration(null);
          onSpeak(false);
        }}
        onError={() => {
          stopSpeaking();
          setAudioNotice(unavailable);
          setVoice(false);
        }}
      />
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
                  aria-label={
                    playing
                      ? "Pause movement"
                      : progress >= length
                        ? "Replay movement"
                        : "Play movement"
                  }
                  onClick={() => {
                    if (progress >= length) seek.current(0);
                    setPlaying(!playing);
                  }}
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
                    setPlaying(false);
                    seek.current(event.currentTarget.valueAsNumber);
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
                aria-label={voice ? "Mute narration" : "Listen to narration"}
                title={voice ? "Mute narration" : "Listen to narration"}
                onClick={() => {
                  onVoiceChange?.(!voice);
                  if (voice) {
                    stopSpeaking();
                    setVoice(false);
                  } else speak(index);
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
