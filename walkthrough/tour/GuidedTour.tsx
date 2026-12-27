import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Headphones,
  Footprints,
  Volume2,
  VolumeX,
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
import { AskAssistant, type AnswerVoice } from "../people/AskAssistant";
import { useCaptions } from "../useCaptions";
import {
  presentationIds,
  presentations,
  roomLessons,
  type PresentationId,
} from "../../src/content/en/presentations";
import { rooms } from "../../src/content/materials";
import type { PointId } from "../architecture";
import type { Destination, Pose } from "../school/layout";
import type { Visit } from "./escort";
import { viewpoints } from "./viewpoints";
import "./tour.css";

const lessons = Object.keys(rooms).flatMap((age) =>
  presentationIds.filter((id) => presentations[id].age === age),
);

type Props = {
  suspended: boolean;
  narrate: boolean;
  setNarrate: (enabled: boolean) => void;
  startWalk: boolean;
  sound: boolean;
  toggleSound: () => void;
  busy: boolean;
  answers: AnswerVoice;
  greeting?: {
    caption: string;
    playing: boolean;
    toggle: () => void;
    stop: () => void;
  };
  onPresent: (id: PresentationId, audio: boolean, atStop: boolean) => void;
  onVisit: (destination: Destination, pose: Pose, walk?: Visit) => void;
  skipWalk: () => void;
  onSpeak: (playing: boolean) => void;
  onClose: () => void;
  onTry: (activity: PointId) => void;
};

export function GuidedTour({
  suspended,
  narrate,
  setNarrate,
  startWalk,
  sound,
  toggleSound,
  busy,
  answers,
  greeting,
  onVisit,
  skipWalk,
  onSpeak,
  onClose,
  onTry,
  onPresent,
}: Props) {
  // Visitors explicitly launch the walking tour. The menu also offers
  // the same stops without travel, independent of the other room motion.
  const [walk, setWalk] = useState(true);
  const [enRoute, setEnRoute] = useState(false);
  const [tour, setTour] = useState<Tour | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [replying, setReplying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const captions = useCaptions("tour-script", !narrate || unavailable);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const id = tour?.route[index];
  const stop = id && tourStop(id);
  const activity = stop?.activity;
  const lesson =
    stop?.reply && id ? roomLessons[viewpoints[id].destination.age] : undefined;
  const presenter = lesson && presentations[lesson].presenter;

  useEffect(() => {
    if (suspended) return;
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
  }, [onSpeak, suspended]);
  useEffect(() => {
    if (suspended) return;
    heading.current?.focus({ preventScroll: true });
    dialog.current?.scrollTo(0, 0);
  }, [id, suspended]);
  // The entrance shortcut launches the same tour as the family menu.
  useEffect(() => {
    if (startWalk) go(tours[0], 0);
  }, []);

  function speak(active: boolean) {
    setPlaying(active);
    onSpeak(active);
  }
  function listen(target: StopId) {
    const track = audio.current!;
    const url = import.meta.env.BASE_URL + "audio/tours/" + target + ".mp3";
    setUnavailable(false);
    if (track.getAttribute("src") !== url || track.error) track.src = url;
    void track.play().catch((reason) => {
      // Some mobile browsers require another tap after a scene change.
      if (
        audio.current === track &&
        track.getAttribute("src") === url &&
        track.paused
      ) {
        if (reason?.name !== "AbortError") setUnavailable(true);
        speak(false);
      }
    });
  }
  function stopVoices() {
    answers.stop();
    greeting?.stop();
  }
  function go(route: Tour, next: number) {
    if (!tour) stopVoices();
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
    setReplying(false);
    setUnavailable(false);
    setTour(route);
    setIndex(next);
    if (route === tours[0]) {
      setEnRoute(true);
      onVisit(destination, pose, {
        stop: target,
        previous: id,
        walk,
        audio: track,
        arrive() {
          setEnRoute(false);
          if (narrate && !document.hidden) listen(target);
        },
      });
    } else {
      onVisit(destination, pose);
      if (narrate) listen(target);
    }
  }
  function present(lesson: PresentationId) {
    stopVoices();
    if (tour) audio.current?.pause();
    onPresent(lesson, narrate, !!tour);
  }
  function close() {
    if (!tour) stopVoices();
    onClose();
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
      className={
        tour
          ? enRoute
            ? "tour-stop tour-moving"
            : "tour-stop"
          : greeting
            ? "tour-menu tour-welcome"
            : "tour-menu"
      }
      aria-labelledby="tour-heading"
      ref={dialog}
      onCancel={close}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <audio
        ref={audio}
        preload="none"
        onTimeUpdate={({ currentTarget }) => {
          if (stop?.reply)
            setReplying(currentTarget.currentTime >= stop.reply.at);
        }}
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
        onClick={close}
      >
        <X />
      </button>
      {stop && tour ? (
        <>
          <small>
            {tour === tours[0] &&
              (enRoute
                ? "Following Olivia · "
                : presenter
                  ? "Olivia & " + presenter + " · "
                  : "Olivia · ")}
            Stop {index + 1} of {tour.route.length}
          </small>
          <h2
            id="tour-heading"
            ref={heading}
            tabIndex={-1}
            aria-describedby={captions.visible ? "tour-script" : undefined}
          >
            {stop.title}
          </h2>
          <p id="tour-script" hidden={!captions.visible || enRoute}>
            {stop.reply ? (
              <>
                <span className={playing && !replying ? "speaking" : undefined}>
                  <strong>Olivia</strong> {stop.caption}
                </span>
                <span className={playing && replying ? "speaking" : undefined}>
                  <strong>{presenter}</strong> {stop.reply.caption}
                </span>
              </>
            ) : (
              stop.caption
            )}
          </p>
          {unavailable && (
            <p role="status">
              Audio unavailable. Read the transcript above or press play to
              retry.
            </p>
          )}
          {enRoute ? (
            <div className="tour-actions">
              <button
                aria-label="Footsteps"
                aria-pressed={sound}
                title={sound ? "Mute footsteps" : "Hear footsteps"}
                onClick={toggleSound}
              >
                {sound ? <Volume2 /> : <VolumeX />}
              </button>
              <button className="primary" onClick={skipWalk}>
                Skip walk <ArrowRight />
              </button>
            </div>
          ) : (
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
              {captions.button}
              {tour === tours[0] && !walk && index < tour.route.length - 1 && (
                <button
                  aria-label="Show walks between stops"
                  title="Show walks between stops"
                  onClick={() => setWalk(true)}
                >
                  <Footprints />
                </button>
              )}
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
              {lesson && (
                <button
                  className="tour-try tour-watch"
                  disabled={busy}
                  onClick={() => present(lesson)}
                >
                  Watch {presenter}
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
          )}
        </>
      ) : (
        <>
          <small>Open house for families</small>
          <h2
            id="tour-heading"
            ref={heading}
            tabIndex={-1}
            aria-describedby={greeting ? "tour-welcome-caption" : undefined}
          >
            Guided tours
          </h2>
          {greeting && <p id="tour-welcome-caption">{greeting.caption}</p>}
          <div className="tour-audio">
            {greeting && (
              <button
                type="button"
                disabled={!narrate}
                onClick={() => {
                  answers.stop();
                  greeting.toggle();
                }}
              >
                {greeting.playing ? (
                  <>
                    <Pause /> Pause voice
                  </>
                ) : (
                  <>
                    <Play /> Listen
                  </>
                )}
              </button>
            )}
            <label className="tour-sound">
              <Headphones /> Play narration
              <input
                type="checkbox"
                checked={narrate}
                onChange={(e) => {
                  if (!e.target.checked) stopVoices();
                  setNarrate(e.target.checked);
                }}
              />
            </label>
          </div>
          <div className="tour-options">
            <button disabled={busy} onClick={() => go(tours[0], 0)}>
              <span>
                {tours[0].title}
                <small>
                  {walk ? "Follow Olivia" : "Skip walks"} ·{" "}
                  {tours[0].route.length} stops
                </small>
              </span>
              <ChevronRight />
            </button>
          </div>
          <label className="tour-sound tour-walk-option">
            <Footprints /> Show walks between stops
            <input
              type="checkbox"
              checked={walk}
              onChange={(e) => setWalk(e.target.checked)}
            />
          </label>
          <AskAssistant
            narrate={narrate}
            answers={{
              ...answers,
              play(topic) {
                greeting?.stop();
                answers.play(topic);
              },
            }}
            onChoose={(topic) => {
              if (topic === "intro") present("cylinder-blocks");
              else
                go(tours[{ school: 0, three: 1, help: 2, math: 3 }[topic]], 0);
            }}
          />
          <div className="tour-lessons">
            <h3>Watch a Montessori guide</h3>
            {lessons.map((lesson) => {
              const { title, age } = presentations[lesson];
              return (
                <button
                  key={lesson}
                  aria-label={title}
                  aria-description={rooms[age].ageLabel}
                  disabled={busy}
                  onClick={() => present(lesson)}
                >
                  <span>
                    {title}
                    <small>{rooms[age].ageLabel}</small>
                  </span>
                  <Play />
                </button>
              );
            })}
          </div>
          <div className="tour-options">
            {tours.slice(1).map((route) => (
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
