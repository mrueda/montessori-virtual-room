import type { TourBookmark } from "./bookmark";
import { tourHost } from "../../src/content/en/assistant";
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
  presentationFor,
  presentations,
  roomLessons,
  type PresentationId,
} from "../../src/content/en/presentations";
import { rooms } from "../../src/content/materials";
import {
  ageGroups,
  isAgeGroup,
  type AgeGroupId,
} from "../../src/domain/material";
import type { PointId } from "../architecture";
import type { Destination, Pose } from "../school/layout";
import type { Visit } from "./escort";
import { viewpoints } from "./viewpoints";
import "./tour.css";

type Props = {
  classroom?: AgeGroupId;
  suspended: boolean;
  narrate: boolean;
  setNarrate: (enabled: boolean) => void;
  start: "menu" | "walk" | "resume";
  bookmark: TourBookmark | null;
  localStop?: StopId;
  onBookmark: (bookmark: TourBookmark) => void;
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
  onPresent: (
    id: PresentationId,
    audio: boolean,
    atStop: boolean,
    age?: AgeGroupId,
  ) => void;
  onVisit: (destination: Destination, pose: Pose, walk?: Visit) => void;
  skipWalk: () => void;
  onSpeak: (playing: boolean) => void;
  onClose: () => void;
  onTry: (activity: PointId) => void;
};

export function GuidedTour({
  classroom,
  suspended,
  narrate,
  setNarrate,
  start,
  bookmark,
  localStop,
  onBookmark,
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
  const [walk, setWalk] = useState(
    start === "walk" ? true : (bookmark?.walk ?? true),
  );
  const resume = localStop;
  const continuing = !!bookmark && !bookmark.finished;
  const localIndex = resume ? tours[0].route.indexOf(resume) : -1;
  const [lessonAge, setLessonAge] = useState<AgeGroupId>(classroom ?? "3-6y");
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
    if (start === "walk") go(tours[0], 0, "restart");
    else if (start === "resume" && resume) go(tours[0], localIndex, "resume");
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
  function go(
    route: Tour,
    next: number,
    mode: "move" | "resume" | "restart" = "move",
  ) {
    if (!tour) stopVoices();
    const target = route.route[next];
    const { destination, pose } = viewpoints[target];
    const track = audio.current!;
    track.pause();
    if (track.currentTime > 0) track.currentTime = 0;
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
      onBookmark({ walk, narrate, finished: false });
      onVisit(destination, pose, {
        stop: target,
        previous: mode === "move" ? id : undefined,
        // Resuming restores Clara and the presenter at the stop itself.
        // Subsequent stops still honour the visitor's choice of walks.
        walk: walk && mode !== "resume",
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
  function present(lesson: PresentationId, age?: AgeGroupId) {
    stopVoices();
    if (tour) audio.current?.pause();
    onPresent(lesson, narrate, !!tour, age);
  }
  function finish() {
    if (tour === tours[0]) onBookmark({ walk, narrate, finished: true });
    onClose();
  }
  function close() {
    if (tour === tours[0]) onBookmark({ walk, narrate, finished: false });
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
                ? "Following " + tourHost + " · "
                : presenter
                  ? tourHost + " & " + presenter + " · "
                  : tourHost + " · ")}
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
                  <strong>{tourHost}</strong> {stop.caption}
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
                aria-label="Footsteps and doors"
                aria-pressed={sound}
                title={
                  sound
                    ? "Mute footsteps and doors"
                    : "Hear footsteps and doors"
                }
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
                    if (index === tour.route.length - 1) finish();
                    else onClose();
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
                <button className="primary" onClick={finish}>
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
            {resume && (
              <button
                disabled={busy}
                onClick={() => go(tours[0], localIndex, "resume")}
              >
                <span>
                  {continuing ? "Resume tour here" : "Start tour here"}
                  <small>
                    {tourStop(resume).title} · Stop {localIndex + 1} of{" "}
                    {tours[0].route.length}
                  </small>
                </span>
                <ChevronRight />
              </button>
            )}
            <button disabled={busy} onClick={() => go(tours[0], 0, "restart")}>
              <span>
                {continuing
                  ? "Restart tour"
                  : bookmark?.finished
                    ? "Retake tour"
                    : tours[0].title}
                <small>
                  {walk ? "From the entrance with " + tourHost : "Skip walks"} ·{" "}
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
            <label>
              <select
                aria-label="Lessons by classroom"
                value={lessonAge}
                onChange={(event) => {
                  const age = event.target.value;
                  if (isAgeGroup(age)) setLessonAge(age);
                }}
              >
                {ageGroups.map((age) => (
                  <option key={age} value={age}>
                    {rooms[age].name.replace(/^The /, "")} ·{" "}
                    {rooms[age].ageLabel}
                  </option>
                ))}
              </select>
            </label>
            {presentationIds.map((lesson) => {
              const script = presentationFor(lesson, lessonAge);
              if (!script) return null;
              const { title, age } = script;
              return (
                <button
                  key={lesson}
                  aria-label={title}
                  aria-description={rooms[age].ageLabel}
                  disabled={busy}
                  onClick={() => present(lesson, age)}
                >
                  <span>{title}</span>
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
