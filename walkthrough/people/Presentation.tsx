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
import "./presentation.css";

type Props = {
  id: PresentationId;
  present: (
    id: PresentationId,
    signal: AbortSignal,
  ) => Promise<PresentationScene | undefined>;
  narrate: boolean;
  onSpeak: (playing: boolean) => void;
  onClose: () => void;
  onTry: () => void;
};

export function Presentation({
  id,
  present,
  narrate,
  onSpeak,
  onClose,
  onTry,
}: Props) {
  const panel = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [lesson, setLesson] = useState<PresentationScene>();
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  const [index, setIndex] = useState(0);
  const [voice, setVoice] = useState(narrate);
  const [silent, setSilent] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const lessonTime = useRef(0);
  const { title: name, steps } = presentations[id];
  const step = steps[index];
  const last = index === steps.length - 1;
  const detail = index === 1 || index === 2;
  const split = id === "cylinder-blocks" ? 30 : 9.8;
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
        track.pause();
        setPlaying(false);
      }
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      track.pause();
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
    setPlaying(detail && !motion.matches);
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

  function speak(next: number) {
    const track = audio.current!;
    setSilent(false);
    const url = import.meta.env.BASE_URL + steps[next].audio;
    track.src = url;
    void track.play().catch(() => {
      if (
        audio.current === track &&
        track.getAttribute("src") === url &&
        track.paused
      ) {
        setVoice(false);
        onSpeak(false);
      }
    });
  }
  useEffect(() => {
    if (lesson && narrate) speak(0);
  }, [lesson, narrate]);
  const change = (next: number) => {
    audio.current?.pause();
    setPlaying(false);
    setIndex(next);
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
        onPlay={() => onSpeak(true)}
        onPause={() => onSpeak(false)}
        onError={() => {
          setSilent(true);
          setVoice(false);
          onSpeak(false);
        }}
      />
      <button
        className="dismiss"
        aria-label="Close presentation"
        onClick={onClose}
      >
        <X />
      </button>
      <small>
        {name} · {index + 1} of {steps.length}
      </small>
      <h2
        tabIndex={-1}
        ref={title}
        id="lesson-title"
        aria-describedby="presentation-caption"
      >
        {error
          ? "The lesson couldn’t load"
          : lesson
            ? step.title
            : "Preparing the table…"}
      </h2>
      {error ? (
        <>
          <p>{step.caption}</p>
          <button className="primary" onClick={() => retry(attempt + 1)}>
            Try again
          </button>
          <button onClick={onTry}>Explore the material</button>
        </>
      ) : (
        lesson && (
          <>
            <p id="presentation-caption">{step.caption}</p>
            {silent && (
              <p role="status">
                Audio unavailable. The text is the complete narration.
              </p>
            )}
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
                  if (voice) audio.current?.pause();
                  else speak(index);
                  setVoice(!voice);
                }}
              >
                {voice ? <Volume2 /> : <VolumeX />}
              </button>
              {last && (
                <button className="lesson-try" onClick={onTry}>
                  Try it
                </button>
              )}
              <button
                className="primary"
                onClick={() => (last ? onClose() : change(index + 1))}
              >
                {last
                  ? "Finish"
                  : index === 0
                    ? "Watch Aisha"
                    : index === 2
                      ? "At home"
                      : "Next"}
                {last ? <Check /> : <ArrowRight />}
              </button>
            </div>
          </>
        )
      )}
    </dialog>
  );
}
