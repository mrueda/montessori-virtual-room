import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Headphones,
  Pause,
  Play,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  tourStop,
  tours,
  type StopId,
  type Tour,
} from "../../src/content/en/tours";
import { AskAssistant } from "../people/AskAssistant";
import type { PresentationId } from "../../src/content/en/presentations";
import type { PointId } from "../architecture";
import type { Destination, Pose } from "../school/layout";
import { viewpoints } from "./viewpoints";
import "./tour.css";

type Props = {
  busy: boolean;
  onPresent: (id: PresentationId, audio: boolean) => void;
  onVisit: (destination: Destination, pose: Pose) => void;
  onSpeak: (playing: boolean) => void;
  onClose: () => void;
  onTry: (activity: PointId) => void;
};

export function GuidedTour({
  busy,
  onVisit,
  onSpeak,
  onClose,
  onTry,
  onPresent,
}: Props) {
  const [tour, setTour] = useState<Tour | null>(null);
  const [index, setIndex] = useState(0);
  const [narrate, setNarrate] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const id = tour?.route[index];
  const stop = id && tourStop(id);
  const activity = stop?.activity;

  useEffect(() => {
    const panel = dialog.current!;
    const track = audio.current!;
    panel.showModal();
    const hide = () => {
      if (document.hidden) track.pause();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      track.pause();
      onSpeak(false);
      panel.close();
    };
  }, [onSpeak]);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    dialog.current?.scrollTo(0, 0);
  }, [id]);

  function speak(active: boolean) {
    setPlaying(active);
    onSpeak(active);
  }
  function listen(target: StopId) {
    const track = audio.current!;
    const url = import.meta.env.BASE_URL + "audio/tours/" + target + ".mp3";
    setUnavailable(false);
    if (track.getAttribute("src") !== url || track.error) track.src = url;
    void track.play().catch(() => {
      // Some mobile browsers require another tap after a scene change.
      if (
        audio.current === track &&
        track.getAttribute("src") === url &&
        track.paused
      )
        speak(false);
    });
  }
  function go(route: Tour, next: number) {
    const target = route.route[next];
    const { destination, pose } = viewpoints[target];
    const track = audio.current!;
    track.pause();
    // Cancel buffered audio as well. A late error for a previous stop must
    // never disable the next recording while visitors read silently.
    if (!narrate && track.hasAttribute("src")) {
      track.removeAttribute("src");
      track.load();
    }
    speak(false);
    setUnavailable(false);
    setTour(route);
    setIndex(next);
    onVisit(destination, pose);
    // Keep playback tied to the visitor's gesture, including on iOS.
    if (narrate) listen(target);
  }
  function toggle() {
    if (playing) {
      audio.current?.pause();
      setNarrate(false);
    } else if (id) {
      setNarrate(true);
      listen(id);
    }
  }

  return (
    <dialog
      className={tour ? "tour-stop" : "tour-menu"}
      aria-labelledby="tour-heading"
      ref={dialog}
      onCancel={onClose}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <audio
        ref={audio}
        preload="none"
        onPlay={({ currentTarget }) => speak(!currentTarget.paused)}
        onPause={({ currentTarget }) => {
          if (currentTarget.paused) speak(false);
        }}
        onEnded={({ currentTarget }) => {
          if (currentTarget.ended) speak(false);
        }}
        onError={({ currentTarget }) => {
          if (!currentTarget.error) return;
          setUnavailable(true);
          speak(false);
        }}
      />
      <button
        className="dismiss"
        aria-label={tour ? "End tour" : "Close tours"}
        title={tour ? "End tour" : "Close tours"}
        onClick={onClose}
      >
        <X />
      </button>
      {stop && tour ? (
        <>
          <small>
            Stop {index + 1} of {tour.route.length}
          </small>
          <h2
            id="tour-heading"
            ref={heading}
            tabIndex={-1}
            aria-describedby="tour-script"
          >
            {stop.title}
          </h2>
          <p id="tour-script">{stop.caption}</p>
          {unavailable && (
            <p role="status">
              Audio unavailable. Read the transcript above or press play to
              retry.
            </p>
          )}
          <div className="tour-actions">
            <button
              aria-label="Previous stop"
              title="Previous stop"
              disabled={!index || busy}
              onClick={() => go(tour, index - 1)}
            >
              <ArrowLeft />
            </button>
            <button
              aria-label={playing ? "Pause narration" : "Play narration"}
              title={playing ? "Pause narration" : "Play narration"}
              onClick={toggle}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            {activity && (
              <button
                className="tour-try"
                disabled={busy}
                onClick={() => {
                  onClose();
                  onTry(activity.id);
                }}
              >
                {activity.label}
              </button>
            )}
            {index === tour.route.length - 1 ? (
              <button className="primary" onClick={onClose}>
                Finish <Check />
              </button>
            ) : (
              <button
                className="primary"
                disabled={busy}
                aria-label="Next stop"
                onClick={() => go(tour, index + 1)}
              >
                Next <ArrowRight />
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <small>Open house for families</small>
          <h2 id="tour-heading" ref={heading} tabIndex={-1}>
            Guided tours
          </h2>
          <label className="tour-sound">
            <Headphones /> Play narration
            <input
              type="checkbox"
              checked={narrate}
              onChange={(e) => setNarrate(e.target.checked)}
            />
          </label>
          <div className="tour-lessons">
            <h3>Watch a Montessori guide</h3>
            <button
              disabled={busy}
              onClick={() => onPresent("cylinder-blocks", narrate)}
            >
              Cylinder Blocks <Play />
            </button>
            <button
              disabled={busy}
              onClick={() => onPresent("color-tablets", narrate)}
            >
              Color Tablets <Play />
            </button>
          </div>
          <AskAssistant
            onChoose={(topic) => {
              if (topic === "intro") onPresent("cylinder-blocks", narrate);
              else
                go(tours[{ school: 0, three: 1, help: 2, math: 3 }[topic]], 0);
            }}
          />
          <div className="tour-options">
            {tours.map((route) => (
              <button
                key={route.title}
                disabled={busy}
                onClick={() => go(route, 0)}
              >
                <span>
                  {route.title}
                  <small>{route.route.length} stops</small>
                </span>
                <ChevronRight />
              </button>
            ))}
          </div>
          <p>
            Each stop has a transcript. Presentations are drafts for educator
            review.
          </p>
        </>
      )}
    </dialog>
  );
}
