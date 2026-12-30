import { studios } from "./school/artsWing";
import { GreenhousePanel } from "./school/GreenhousePanel";
import { key as houseKey, loadHouse } from "./school/greenhouseState";
import { GardenMeal } from "./school/GardenMeal";
import {
  presentations,
  presentationFor,
  classroomGuides,
  roomPresenter,
  isPresentation,
  roomLessons,
  type PresentationId,
} from "../src/content/en/presentations";
import { Presentation } from "./people/Presentation";
import { isProject, projectIds, projects } from "../src/content/en/community";
import { Library as StudyLibrary } from "../src/activities/library/Library";
import ProjectLink from "../src/components/ProjectLink";
import AboutCredits from "../src/components/AboutCredits";
import { roomLink, rememberView } from "../src/navigation/roomView";
import { rooms, materialsForRoom } from "../src/content/materials";
import { isAgeGroup, type MaterialId } from "../src/domain/material";
import { createSchool, type SchoolRenderer } from "./school/renderer";
import {
  schoolUrl,
  schoolPlace,
  saveReturn,
  readReturn,
  leavingRoom,
  upperRooms,
  type Pose,
  type Destination,
} from "./school/layout";
import { instruction, workMessage } from "./towerWork";
import type { Weather } from "./school/atmosphere";
import { staff, tourHost, welcome } from "../src/content/en/assistant";
import { itinerary, type Leg } from "./tour/route";
import type { Visit } from "./tour/escort";
import { readTour, saveTour, stopHere } from "./tour/bookmark";
import { GuidedTour } from "./tour/GuidedTour";
import { IrrigationPanel } from "./school/irrigationPanel";
import { irrigationPose } from "./school/irrigation";
import { SchoolMap, DoorMarkers, WalkButton } from "./school/Navigation";
import type { PointId } from "./architecture";
import {
  observations,
  samples,
  proportion,
} from "../src/activities/soil-study/model";
import { isTableId } from "./table";
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  CircleHelp,
  Compass,
  Sun,
  Sunset,
  CloudRain,
  DoorOpen,
  Headphones,
  Footprints,
  Rabbit,
  Sprout,
  Map,
  Trees,
  Library,
  ChevronDown,
  Play,
  RotateCcw,
  ScanEye,
  Undo2,
  Bird,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { initialState, isComplete } from "../src/activities/pink-tower/model";
import { towerCheck } from "../src/activities/shared/checkWork";
import { content } from "../src/content/en/materials";
import { activityContent } from "../src/content/en/activities";
import { enterRoom } from "./explore";
import type { Snapshot } from "./explore";
import "./preview.css";

const featured = "pink-tower";
const start: Snapshot = {
  bench: null,
  table: null,
  view: "room",
  inspecting: null,
  state: initialState(),
  demo: false,
  checking: false,
  sound: true,
  cycle: null,
};
const base = import.meta.env.BASE_URL;
const Rabbits = lazy(() => import("../src/activities/rabbits/Rabbits"));
const Garden = lazy(() => import("../src/activities/garden/Garden"));
function initialEntry(): { destination: Destination; pose?: Pose } {
  const requested = schoolPlace(location.search);
  if (new URLSearchParams(location.search).get("resume") === "1") {
    const saved = readReturn(requested.age);
    const destination = saved
      ? { age: saved.age, place: saved.place }
      : requested;
    history.replaceState(null, "", schoolUrl(destination));
    return { destination, pose: saved };
  }
  if (requested.place === "room" && requested.age === "12-18y") {
    const section = new URLSearchParams(location.search).get("section");
    const area = upperRooms.find((item) => item.id === section);
    if (area) return { destination: requested, pose: area.pose };
  }
  return { destination: requested };
}

function Classroom({ finishOpening }: { finishOpening: () => void }) {
  const [entry, setEntry] = useState(initialEntry);
  const { age } = entry.destination;
  const [place, setPlace] = useState(entry.destination.place);
  const campus = entry.destination.place !== "room";
  const approach = entry.destination.place === "entrance";
  const environment = rooms[age];
  const selection = campus
    ? []
    : materialsForRoom(environment).map((m) => m.id);
  const places = campus ? [] : (environment.guide?.points ?? []);
  const adolescent = !campus && age === "12-18y";
  const name =
    place === "entrance"
      ? "School entrance"
      : place === "yard"
        ? "Schoolyard"
        : place === "hallway"
          ? "School hallway"
          : environment.name.replace(/^The /, "");
  const school = useRef<SchoolRenderer | null>(null);
  const [house, setHouse] = useState(loadHouse);
  const [saved, setSaved] = useState(true);
  const [weather, setWeather] = useState<Weather>("morning");
  const [changing, setChanging] = useState(false);
  const [tour, setTour] = useState<false | "menu" | "walk" | "resume">(false);
  const [bookmark, setBookmark] = useState(readTour);
  const [tourVoice, setTourVoice] = useState(bookmark?.narrate ?? true);
  const localStop = stopHere({ age, place });
  const canResume = !!localStop && !!bookmark && !bookmark.finished;
  const [presentation, setPresentation] = useState<{
    id: PresentationId;
    age: typeof age;
    audio: boolean;
  } | null>(null);
  const presenting = !!presentation;
  const toursButton = useRef<HTMLButtonElement>(null);
  const harvestButton = useRef<HTMLButtonElement>(null);
  const animalButton = useRef<HTMLButtonElement>(null);
  const plantButton = useRef<HTMLButtonElement>(null);
  const inTour = useRef(false);
  const walking = useRef<{ legs: Leg[]; visit: Visit; skip: boolean } | null>(
    null,
  );
  const nextProject = useRef<"yard" | "classroom" | null>(null);
  useEffect(() => {
    document.title = name + " · Montessori Virtual Room";
  }, [name]);
  const surface = useRef<HTMLCanvasElement>(null),
    overlay = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof enterRoom> | null>(null);
  const [point, setPoint] = useState<number | null>(null);
  const [speaker, setSpeaker] = useState<"luca" | "guide" | null>(null);
  const visitor = speaker === "guide" ? null : speaker;
  const greeting = useRef<HTMLAudioElement>(null);
  const [speaking, setSpeaking] = useState(false);
  const [answer, setAnswer] = useState(false);
  function playClip(file: string, isAnswer = false) {
    const track = greeting.current;
    if (!track) return;
    setAnswer(isAnswer);
    const src = base + "audio/presentations/" + file + ".mp3";
    if (track.getAttribute("src") !== src || track.error) track.src = src;
    void track.play().catch(() => {
      if (track.paused) setSpeaking(false);
    });
  }
  function pauseGreeting() {
    greeting.current?.pause();
    setSpeaking(false);
    api.current?.redraw();
  }
  // The garden and map introductions belong to their teachers’ own
  // classroom points. They can be played as recordings without a second
  // copy of the teacher standing out in the yard or the hallway.
  const introduction =
    point === null
      ? null
      : adolescent && places[point]?.id === "land"
        ? "olivia"
        : !campus && age === "6-9y" && places[point]?.id === "concrete"
          ? "ella"
          : null;
  const invitation = visitor ?? introduction;
  function toggleGreeting() {
    if (speaking && !answer) pauseGreeting();
    else playClip(invitation ?? "welcome");
  }
  function greet(id: NonNullable<typeof speaker>) {
    const track = greeting.current;
    if (!track) return;
    // Returning for a new conversation starts the invitation again. Only
    // Listen inside the open conversation resumes a paused sentence.
    if (track.currentTime > 0) track.currentTime = 0;
    setSpeaker(id);
    api.current?.meet(id, track);
    playClip(id === "guide" ? "welcome" : id);
    if (id === "guide") setTour("menu");
  }
  useEffect(() => {
    const track = greeting.current;
    const hide = () => {
      if (document.hidden) pauseGreeting();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      track?.pause();
    };
  }, []);
  const requestedWork = useRef(
    new URLSearchParams(location.search).get("activity"),
  );
  const request = useRef(new URLSearchParams(location.search).get("demo"));
  function depart(view?: "flat") {
    const pose = api.current?.viewpoint();
    if (pose) saveReturn({ age, place }, pose);
    if (view) rememberView(view);
  }
  function navigate(
    destination: Destination,
    pose?: Pose,
    mode: "navigate" | "history" | "tour" = "navigate",
  ) {
    close();
    if (mode === "tour") {
      if (!inTour.current) {
        history.replaceState({ pose: api.current?.viewpoint() }, "");
        history.pushState(null, "", schoolUrl(destination));
        inTour.current = true;
      }
      history.replaceState({ pose }, "", schoolUrl(destination));
      if (
        !campus &&
        destination.age === age &&
        destination.place === "room" &&
        pose
      ) {
        api.current?.focus(pose);
        return;
      }
    } else if (mode === "navigate") {
      if (
        destination.age === age &&
        schoolPlace(location.search).place === destination.place
      ) {
        api.current?.home();
        return;
      }
      history.replaceState({ pose: api.current?.viewpoint() }, "");
      history.pushState(null, "", schoolUrl(destination));
    }
    if (
      campus &&
      !approach &&
      (destination.place === "hallway" || destination.place === "yard") &&
      age === destination.age
    ) {
      api.current?.travelTo(destination.place, pose);
      return;
    }
    setChanging(true);
    update({ ...start, sound: school.current?.sound ?? start.sound });
    setEntry({ destination, pose });
    setPlace(destination.place);
  }
  // Keep the entire walk in one history entry. Changing rooms replaces
  // the renderer's scene, while the voice and controls stay mounted.
  function beginLeg() {
    const walk = walking.current;
    if (!walk || !api.current) return;
    const leg = walk.legs[0];
    api.current.lead(
      leg,
      walk.visit.audio,
      (metres) => {
        if (walking.current !== walk) return;
        walk.legs.shift();
        if (walk.skip && walk.legs.length > 1) walk.legs = walk.legs.slice(-1);
        if (walk.legs.length) {
          const next = walk.legs[0];
          next.strideOffset = metres;
          if (leg.stairs === "up" || next.stairs === "down") {
            // Both flights and the classroom share the upper scene.
            history.replaceState(
              { pose: next.arrive },
              "",
              schoolUrl(next.destination),
            );
            beginLeg();
          } else if (
            leg.destination.place !== "room" &&
            next.destination.place !== "room"
          ) {
            // The garden and hallway share one scene in either direction.
            history.replaceState(
              { pose: next.arrive },
              "",
              schoolUrl(next.destination),
            );
            setPlace(next.destination.place);
            beginLeg();
          } else enterLeg(next);
        } else {
          walking.current = null;
          if (leg.door === "front-door") setPlace("hallway");
          walk.visit.arrive();
        }
      },
      walk.visit.walk,
    );
    if (walk.skip) api.current.skipWalk();
  }
  function enterLeg(leg: Leg) {
    history.replaceState({ pose: leg.arrive }, "", schoolUrl(leg.destination));
    setChanging(true);
    update({ ...start, sound: school.current?.sound ?? start.sound });
    // Every fresh school walk starts outside, even after a classroom
    // visit. The exterior includes the hall through the first stop.
    const arrival: Destination =
      leg.door === "front-door"
        ? { ...leg.destination, place: "entrance" }
        : leg.destination;
    setEntry({ destination: arrival, pose: leg.camera });
    setPlace(arrival.place);
  }
  function visitStop(destination: Destination, pose: Pose, guided?: Visit) {
    if (!guided) {
      navigate(destination, pose, "tour");
      return;
    }
    const legs = itinerary(
      guided.stop,
      guided.previous,
      guided.stop === "welcome" && !guided.previous,
      !guided.walk,
    );
    if (!legs.length) {
      navigate(destination, pose, "tour");
      guided.arrive();
      return;
    }
    close();
    if (!inTour.current) {
      history.replaceState({ pose: api.current?.viewpoint() }, "");
      history.pushState(null, "", schoolUrl(destination));
      inTour.current = true;
    }
    walking.current = { legs, visit: guided, skip: false };
    const first = legs[0];
    if (
      first.door === "front-door"
        ? approach
        : place === first.destination.place &&
          (campus || age === first.destination.age)
    ) {
      history.replaceState(
        { pose: first.arrive },
        "",
        schoolUrl(first.destination),
      );
      beginLeg();
    } else enterLeg(first);
  }
  function skipWalk() {
    if (!walking.current) return;
    walking.current.skip = true;
    api.current?.skipWalk();
  }
  function visit(id: PointId) {
    if (id === "upper-link") {
      if (adolescent)
        navigate(
          { age, place: "hallway" },
          { upper: true, x: 1.75, z: -5.7, yaw: -Math.PI / 2, pitch: -0.08 },
        );
      else
        navigate(
          { age: "12-18y", place: "room" },
          { x: 2.45, z: 3.58, yaw: -0.85, pitch: -0.12 },
        );
      return;
    }
    if (id === "bookshelf") setReading(true);
    else if (id === "rabbits" || id === "planting") {
      if (place === "yard") api.current?.go(id);
      else {
        request.current = id;
        navigate({ age, place: "yard" });
      }
    } else if (id === "rainwater" && campus) api.current?.go("irrigation");
    else if (id === "front-door") navigate({ age, place: "hallway" });
    else if (id === "front-exit")
      navigate(
        { age, place: "entrance" },
        { x: 0, z: 9.5, yaw: Math.PI, pitch: -0.07 },
      );
    else if (id === "class-guide") startLesson(roomLessons[age], true);
    else if (id === "guide" || id === "luca") greet(id);
    else if (id === "entrance") navigate({ age, place: "entrance" });
    else if (isAgeGroup(id)) navigate({ age: id, place: "room" });
    else if (id === "exit")
      navigate({ age, place: "hallway" }, leavingRoom(age));
    else if (id === "yard" || id === "hallway") navigate({ age, place: id });
    else if (id === "science-lab" || isProject(id)) api.current?.beginBench(id);
    else if (id.startsWith("guide-")) {
      const index = Number(id.slice(6));
      api.current?.lookAtPoint(index);
      setPoint(index);
    } else {
      const material = selection.find((item) => item === id);
      if (material) api.current?.inspect(material);
    }
  }
  function switchProject(destination: "yard" | "classroom") {
    nextProject.current = destination;
    if (destination === "yard")
      navigate({ age: "12-18y", place: "yard" }, irrigationPose);
    else navigate({ age: "12-18y", place: "room" });
  }
  function startLesson(
    id: PresentationId,
    audio: boolean,
    atStop = false,
    requestedAge?: typeof age,
  ) {
    if (!atStop) setTour(false);
    close();
    const roomAge =
      requestedAge ??
      (!campus && presentationFor(id, age) ? age : presentations[id].age);
    if (campus || age !== roomAge) navigate({ age: roomAge, place: "room" });
    else if (snapshot.view !== "room") api.current?.go("room");
    else api.current?.dismiss();
    setPresentation({ id, audio, age: roomAge });
  }
  // The direct 2D link and the end of a lesson lead to the same mat.
  function beginWork(id: MaterialId | "cell-model") {
    if (id === "pink-tower") api.current?.go("mat");
    else if (isTableId(id)) {
      api.current?.inspect(id);
      api.current?.beginTable();
    } else api.current?.beginBench(id);
  }
  function finishLesson(tryMaterial = false) {
    setPresentation(null);
    if (tryMaterial && presentation && presentation.id !== "nido") {
      beginWork(presentation.id);
    } else if (!tour)
      requestAnimationFrame(() =>
        toursButton.current?.focus({ preventScroll: true }),
      );
  }
  function endTour(restoring = false) {
    walking.current = null;
    const here = api.current?.endWalk();
    // The tour uses the exterior scene all the way to Nido. Only load
    // the free-roaming campus if the visitor stays in the hallway.
    if (
      !restoring &&
      here &&
      (here !== schoolPlace(location.search).place ||
        (approach && here === "hallway"))
    ) {
      const pose = api.current?.viewpoint();
      if (approach && here === "hallway") {
        if (pose) pose.z = Math.min(8.02, pose.z);
        setEntry({ destination: { age, place: here }, pose });
      }
      history.replaceState({ pose }, "", schoolUrl({ age, place: here }));
      setPlace(here);
    }
    if (speaker === "guide") close();
    inTour.current = false;
    setTour(false);
  }
  const [snapshot, update] = useState(start);

  const [help, setHelp] = useState(false),
    [notes, setNotes] = useState(false);
  const [reading, setReading] = useState(false);
  const [library, setLibrary] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const garden = useRef<HTMLAudioElement>(null);
  const [birds, setBirds] = useState(false);
  useEffect(() => {
    const track = garden.current!;
    function sync() {
      if (!birds || speaking || playing || document.hidden) {
        track.pause();
        return;
      }
      void track.play().catch((error: Error) => {
        if (error.name !== "AbortError") setBirds(false);
      });
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [birds, speaking, playing]);
  const { view, state, inspecting, sound, table, bench, cycle } = snapshot;
  // Keep the walk and its history entry alive while the visitor borrows
  // the camera for a presentation or tries the material at this stop.
  const awayFromTour = !!tour && (presenting || view !== "room");
  const touring = !!tour && !awayFromTour;
  useLayoutEffect(() => {
    api.current?.pauseWalk(awayFromTour);
  }, [awayFromTour]);
  // These launch buttons unmount during the experience. Restore keyboard
  // focus after closing, unless a tour has opened another activity.
  const priorMode = useRef({ tour, view });
  useEffect(() => {
    const prior = priorMode.current;
    priorMode.current = { tour, view };
    if (tour || view !== "room" || inspecting) return;
    const trigger = prior.tour
      ? toursButton
      : prior.view === "rabbits"
        ? animalButton
        : prior.view === "planting"
          ? plantButton
          : prior.view === "irrigation"
            ? harvestButton
            : null;
    trigger?.current?.focus({ preventScroll: true });
  }, [tour, view, inspecting]);
  const lab = bench?.lab;
  const project = bench && isProject(bench.id) ? projects[bench.id] : null;
  const controls = bench
    ? api.current?.bench
    : table
      ? api.current?.table
      : api.current;
  const { demo, checking } = bench ?? table ?? snapshot;
  const demonstrator = roomPresenter(age, bench?.id);
  const room = view === "room",
    shelf = view === "shelf",
    mat = view === "mat";
  const currentMaterial =
    mat || shelf || cycle
      ? "pink-tower"
      : (inspecting ?? table?.id ?? bench?.id);
  const flatMaterial = selection.find((id) => id === currentMaterial);
  const working = (mat || table || bench) && !cycle ? flatMaterial : undefined;
  useEffect(() => {
    // Update the current entry only, so Back still returns to the previous
    // room. A page restored from history may have newer work from 2D.
    if (tour || changing || requestedWork.current || presenting) return;
    const url = new URL(location.href);
    if (working) {
      url.searchParams.set("age", age);
      url.searchParams.set("activity", working);
      url.searchParams.delete("demo");
    } else url.searchParams.delete("activity");
    if (url.href !== location.href)
      history.replaceState(history.state, "", url);
    if (!working) return;
    function resume(e: PageTransitionEvent) {
      if (e.persisted && working) beginWork(working);
    }
    window.addEventListener("pageshow", resume);
    return () => window.removeEventListener("pageshow", resume);
  }, [working, age, tour, changing, presenting]);
  const complete = bench?.complete ?? table?.complete ?? isComplete(state);
  const info =
    content[
      inspecting ??
        table?.id ??
        (bench && !isProject(bench.id) && bench.id !== "science-lab"
          ? bench.id
          : featured)
    ];
  const dialog = useRef<HTMLDialogElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = actions.current;
    if (!bar) return;
    // Some mobile browsers discard the next synthesized click after dragging.
    // Handle a tap released over its original button and suppress that click.
    function activate(event: TouchEvent) {
      if (
        !event.cancelable ||
        event.changedTouches.length !== 1 ||
        event.touches.length
      )
        return;
      const button = (event.target as Element).closest("button");
      const touch = event.changedTouches[0];
      if (
        !button ||
        button.disabled ||
        !button.contains(
          document.elementFromPoint(touch.clientX, touch.clientY),
        )
      )
        return;
      event.preventDefault();
      button.click();
    }
    bar.addEventListener("touchend", activate, { passive: false });
    return () => bar.removeEventListener("touchend", activate);
  }, [view]);
  useEffect(() => {
    function restore(e: PopStateEvent) {
      setPresentation(null);
      endTour(true);
      nextProject.current = null;
      requestedWork.current = new URLSearchParams(location.search).get(
        "activity",
      );
      if (!location.hash)
        navigate(schoolPlace(location.search), e.state?.pose, "history");
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  });
  useEffect(() => {
    return () => school.current?.dispose();
  }, []);
  useEffect(() => {
    try {
      school.current ??= createSchool(surface.current!);
      api.current = enterRoom(
        school.current,
        overlay.current!,
        update,
        () => {
          finishOpening();
          if (!request.current) rememberView("immersive");
          setChanging(false);
          if (nextProject.current === "yard") api.current?.go("irrigation");
          if (nextProject.current === "classroom")
            api.current?.beginBench("rainwater");
          nextProject.current = null;
          const work = selection.find((id) => id === requestedWork.current);
          requestedWork.current = null;
          if (work && !request.current) beginWork(work);
          const demoId = request.current;
          request.current = null;
          if (
            entry.destination.place === "yard" &&
            (demoId === "rabbits" || demoId === "planting")
          )
            api.current?.go(demoId);
          if (!campus && demoId) {
            const material = selection.find((id) => id === demoId);
            const params = new URLSearchParams(location.search);
            const variant =
              demoId === "piano"
                ? Number(params.get("tune"))
                : demoId === "market" && params.get("order") === "600"
                  ? 600
                  : undefined;
            if (isPresentation(demoId) && presentationFor(demoId, age))
              startLesson(demoId, true);
            else if (material) api.current?.watch(material);
            else if (
              adolescent &&
              (demoId === "science-lab" || isProject(demoId))
            )
              api.current?.watch(demoId, variant);
          }
        },
        entry.destination,
        entry.pose,
        visit,
        (next) => {
          if (schoolPlace(location.search).place !== next)
            history.pushState(null, "", schoolUrl({ age, place: next }));
          setPlace(next);
        },
      );
      // Put Clara in the first frame of the incoming room, before it
      // can briefly show another host standing in her place.
      if (walking.current) beginLeg();
    } catch (e) {
      console.error(e);
      finishOpening();
      location.replace(
        roomLink(
          age,
          selection.find((id) => id === requestedWork.current),
        ),
      );
    }
    return () => {
      api.current?.dispose();
      api.current = null;
    };
  }, [entry, finishOpening]);
  useEffect(() => {
    api.current?.setWeather(weather);
  }, [entry, weather]);
  useEffect(() => {
    api.current?.updateHouse(house);
  }, [entry, house, place, snapshot.greenhouse]);
  useEffect(() => {
    api.current?.pause(
      presenting ||
        reading ||
        touring ||
        help ||
        notes ||
        library ||
        visitor !== null ||
        point !== null,
    );
    if (help || notes || library || visitor !== null || point !== null)
      dialog.current?.showModal();
    else dialog.current?.close();
  }, [
    help,
    notes,
    library,
    visitor,
    point,
    touring,
    entry,
    presenting,
    reading,
  ]);
  useEffect(() => {
    setPlaying(false);
    audio.current?.pause();
  }, [inspecting, view]);
  function listen() {
    const a = audio.current;
    if (!a) return;
    if (!a.paused) a.pause();
    else void a.play().catch(() => setPlaying(false));
  }
  function close() {
    if (point !== null || speaker) api.current?.endLook();
    pauseGreeting();
    setReading(false);
    setSpeaker(null);
    setPoint(null);
    setLibrary(false);
    setHelp(false);
    setNotes(false);
  }
  return (
    <main
      className={"experience " + view + (changing ? " changing" : "")}
      data-place={place}
      aria-busy={changing}
      onPointerUpCapture={() => school.current?.unlockSound()}
      onClickCapture={() => school.current?.unlockSound()}
      onKeyDownCapture={() => school.current?.unlockSound()}
    >
      <audio
        ref={greeting}
        preload="none"
        data-voice="greeting"
        onPlay={({ currentTarget }) => {
          setSpeaking(!currentTarget.paused);
          api.current?.redraw();
        }}
        onPause={({ currentTarget }) => {
          if (currentTarget.paused) setSpeaking(false);
          api.current?.redraw();
        }}
        onEnded={pauseGreeting}
        onError={pauseGreeting}
      />
      <audio ref={garden} preload="none" loop src={base + "audio/garden.mp3"} />
      <canvas
        ref={surface}
        aria-label={name + " 3D walkthrough"}
        tabIndex={0}
      />
      <div
        className="overlays"
        hidden={touring || presenting || !!visitor}
        ref={overlay}
        key={approach ? "entrance" : campus ? "campus" : age}
      >
        {campus && !approach && (
          <>
            <button
              className="marker featured doorway"
              hidden
              data-anchor="kitchen-door"
              onClick={() => api.current?.kitchenDoor()}
            >
              <span className="dot" />
              <span className="label">
                {snapshot.inKitchen ? "Exit kitchen" : "Enter kitchen"}
                <ChevronRight />
              </span>
            </button>
            <button
              className="marker featured doorway"
              hidden
              data-anchor="salad"
              onClick={() => api.current?.meal("start")}
            >
              <span className="dot" />
              <span className="label">
                Make salad
                <ChevronRight />
              </span>
            </button>
          </>
        )}
        {campus && !approach && (
          <button
            className="marker featured doorway"
            hidden
            data-anchor="green-bench"
            onClick={() => api.current?.greenhouseCare(true)}
          >
            <span className="dot" />
            <span className="label">
              Tend plants
              <ChevronRight />
            </span>
          </button>
        )}
        {campus && !approach && (
          <button
            className="marker featured doorway"
            hidden
            data-anchor="arts-stair"
            onClick={() => api.current?.visitArts(-1)}
          >
            <span className="dot" />
            <span className="label">Creative Arts ↑</span>
          </button>
        )}
        {((campus && !approach) || adolescent) && (
          <button
            className="marker featured doorway"
            hidden
            data-anchor="upper-link"
            onClick={() => api.current?.interact("upper-link")}
          >
            <span className="dot" />
            <span className="label">
              {adolescent ? "Upstairs hallway" : "Adolescent Community"}
              <ChevronRight />
            </span>
          </button>
        )}
        <DoorMarkers
          age={age}
          campus={campus}
          approach={approach}
          startTour={() => setTour("walk")}
          visit={(id) => api.current?.interact(id)}
        />
        {campus && !approach && (
          <button
            className="marker featured doorway"
            hidden
            data-anchor="rainwater"
            aria-label="Explore rainwater tanks"
            onClick={() => visit("rainwater")}
          >
            <span className="dot" />
            <span className="label">
              Rain harvest
              <ChevronRight />
            </span>
          </button>
        )}
        {campus &&
          !approach &&
          (["rabbits", "planting"] as const).map((id) => (
            <button
              key={id}
              className="marker featured doorway"
              hidden
              data-anchor={id}
              aria-label={
                id === "rabbits"
                  ? "Explore rabbit enclosure"
                  : "Explore vegetable bed"
              }
              onClick={() => visit(id)}
            >
              <span className="dot" />
              <span className="label">
                {id === "rabbits" ? "Rabbits" : "Planting"}
                <ChevronRight />
              </span>
            </button>
          ))}
        <div className="pieces" aria-label="Loose cubes">
          {Array.from({ length: 10 }, (_, i) => (
            <button
              key={i}
              hidden
              className="piece"
              data-anchor={i + 1}
              aria-pressed={state.selected === i + 1}
              aria-label={"Pick up cube " + (i + 1) + " of 10"}
              onClick={(e) => {
                if (e.detail === 0) api.current?.select(i + 1);
              }}
            />
          ))}
        </div>
        <button
          className="place"
          hidden
          data-anchor="place"
          aria-label="Place cube in the center"
          onClick={() => api.current?.place()}
        >
          <Check size={19} />
        </button>
        <button
          className="work-point"
          data-anchor="carry"
          aria-label="Move the highlighted object"
          hidden
          onClick={(event) => {
            if (!event.detail) api.current?.carry();
          }}
        >
          <span className="dot" />
        </button>
        {!campus && (
          <button
            className="marker guide-marker class-guide"
            hidden
            data-anchor="class-guide"
            aria-label={
              "Watch " +
              presentations[roomLessons[age]].title +
              " with " +
              presentations[roomLessons[age]].presenter
            }
            onClick={() => visit("class-guide")}
          >
            <span className="number">
              <Play size={16} />
            </span>
            <span className="label">
              {presentations[roomLessons[age]].title}
            </span>
          </button>
        )}
        {adolescent && (
          <button
            className="marker guide-marker class-guide"
            hidden
            data-anchor="luca"
            aria-label={"Meet Luca, " + staff.luca.role.toLowerCase()}
            onClick={() => visit("luca")}
          >
            <span className="number">
              <Volume2 size={16} />
            </span>
            <span className="label">Meet Luca</span>
          </button>
        )}
        {places.map((p, i) => (
          <button
            key={p.id}
            className="marker guide-marker"
            hidden
            data-anchor={"guide-" + i}
            aria-label={p.title}
            onClick={() => visit(`guide-${i}`)}
          >
            <span className="number">{i + 1}</span>
            <span className="label">{p.title}</span>
          </button>
        ))}
        {adolescent && (
          <button
            className="marker featured"
            hidden
            data-anchor="bookshelf"
            aria-label="Open library"
            onClick={() => visit("bookshelf")}
          >
            <span className="dot" />
            <span className="label">
              <BookOpen size={16} /> Study library <ChevronRight />
            </span>
          </button>
        )}
        {adolescent && (
          <button
            className="marker featured"
            hidden
            data-anchor="science-lab"
            aria-label="Open science lab"
            onClick={() => visit("science-lab")}
          >
            <span className="dot" />
            <span className="label">
              Science lab <ChevronRight />
            </span>
          </button>
        )}
        {adolescent &&
          projectIds
            .filter((id) => id !== "light" && id !== "gravity")
            .map((id) => (
              <button
                key={id}
                hidden
                className="marker featured"
                data-anchor={id}
                aria-label={"Open " + projects[id].title}
                onClick={() => visit(id)}
              >
                <span className="dot" />
                <span className="label">
                  {projects[id].title}
                  <ChevronRight />
                </span>
              </button>
            ))}
        {selection.map((id) => (
          <button
            key={id}
            className={"marker " + (id === featured ? "featured" : "")}
            hidden
            data-anchor={id}
            aria-label={"Explore " + content[id].name}
            onClick={() => api.current?.inspect(id)}
          >
            <span className="dot" />
            <span className="label">
              {content[id].name}
              <ChevronRight size={15} />
            </span>
          </button>
        ))}
      </div>
      {reading && <StudyLibrary close={() => setReading(false)} />}
      {presentation && !changing && api.current && (
        <Presentation
          id={presentation.id}
          age={presentation.age}
          narrate={presentation.audio}
          fromTour={!!tour}
          onVoiceChange={tour ? setTourVoice : undefined}
          present={api.current.present}
          onClose={() => finishLesson()}
          onTry={() => finishLesson(true)}
          onSpeak={setPlaying}
        />
      )}
      {tour && (
        <GuidedTour
          classroom={campus ? undefined : age}
          suspended={awayFromTour}
          narrate={tourVoice}
          setNarrate={setTourVoice}
          start={tour}
          bookmark={bookmark}
          localStop={localStop}
          onBookmark={(next) => {
            setBookmark(next);
            saveTour(next);
          }}
          sound={sound}
          toggleSound={() => api.current?.toggleSound()}
          answers={{
            playing: speaking && answer,
            play: (topic) => playClip("ask-" + topic, true),
            stop: () => {
              if (answer) pauseGreeting();
            },
          }}
          greeting={
            speaker === "guide"
              ? {
                  caption: welcome,
                  playing: speaking && !answer,
                  toggle: toggleGreeting,
                  stop: () => {
                    if (!answer) pauseGreeting();
                  },
                }
              : undefined
          }
          onPresent={startLesson}
          busy={changing}
          onVisit={visitStop}
          skipWalk={skipWalk}
          onSpeak={setPlaying}
          onClose={() => endTour()}
          onTry={visit}
        />
      )}
      {view === "irrigation" && (
        <IrrigationPanel
          onBack={() => switchProject("classroom")}
          onClose={() => api.current?.go("room")}
        />
      )}
      {(view === "rabbits" || view === "planting") && (
        <Suspense
          fallback={
            <div className="message" role="status">
              Preparing the schoolyard…
            </div>
          }
        >
          {view === "rabbits" ? (
            <Rabbits
              age={age}
              onCare={api.current?.care}
              onMotion={api.current?.setRabbitMotion}
              onClose={() => api.current?.go("room")}
            />
          ) : (
            <Garden
              adolescent={age === "12-18y"}
              onPlot={api.current?.plant}
              onClose={() => api.current?.go("room")}
            />
          )}
        </Suspense>
      )}
      {snapshot.greenhouse && (
        <GreenhousePanel
          house={house}
          saved={saved}
          weather={weather}
          sky={setWeather}
          close={() => api.current?.greenhouseCare(false)}
          change={(next) => {
            setHouse(next);
            try {
              localStorage.setItem(houseKey, JSON.stringify(next));
              setSaved(true);
            } catch {
              setSaved(false);
            }
          }}
        />
      )}
      {snapshot.meal !== undefined && (
        <GardenMeal
          step={snapshot.meal}
          act={(cmd) => api.current?.meal(cmd)}
        />
      )}
      <header
        hidden={
          snapshot.greenhouse ||
          snapshot.meal !== undefined ||
          presenting ||
          view === "irrigation" ||
          view === "planting" ||
          view === "rabbits"
        }
      >
        <div className="identity glass">
          {!room && (
            <button
              className="back"
              title={tour ? "Back to tour" : "Return to the room"}
              aria-label={
                tour
                  ? "Back to tour"
                  : lab
                    ? "Close science lab"
                    : "Return to the room"
              }
              onClick={() => api.current?.go("room")}
            >
              <ArrowLeft size={22} />
              {tour && <span>Tour</span>}
            </button>
          )}
          <div>
            {!room && (
              <small>
                {bench
                  ? (project?.area ??
                    (lab
                      ? "Science lab"
                      : materialsForRoom(environment).find(
                          (m) => m.id === bench.id,
                        )?.area))
                  : table?.id === "pouring" || table?.id === "dressing-frame"
                    ? "Practical Life"
                    : "Sensorial"}
              </small>
            )}
            <h1>
              {room ? (
                <label className="age-picker">
                  <span className="location-name">
                    {snapshot.arts ? "Creative Arts" : name}
                    {!campus && (
                      <span className="location-detail">
                        {environment.ageLabel}
                      </span>
                    )}
                  </span>
                  <ChevronDown aria-hidden="true" />
                  <select
                    aria-label="Change classroom"
                    value={campus ? place : age}
                    onChange={(event) => {
                      const id = event.target.value;
                      event.target.blur();
                      if (
                        isAgeGroup(id) ||
                        id === "yard" ||
                        id === "hallway" ||
                        id === "entrance"
                      )
                        visit(id);
                    }}
                  >
                    <option value="entrance">School entrance</option>
                    <option value="hallway">School hallway</option>
                    <option value="yard">Schoolyard</option>
                    {Object.entries(rooms).map(([id, r]) => (
                      <option key={id} value={id}>
                        {r.name} · {r.ageLabel}
                      </option>
                    ))}
                  </select>
                </label>
              ) : project ? (
                project.title
              ) : lab ? (
                "Soil study"
              ) : (
                info.name
              )}
            </h1>
          </div>
        </div>
        <div
          className="tools glass"
          hidden={!!tour}
          role="group"
          aria-label="Classroom controls"
        >
          {room && place === "yard" && (
            <label
              className="weather-picker age-picker"
              title="Schoolyard weather"
            >
              {weather === "morning" ? (
                <Sun />
              ) : weather === "evening" ? (
                <Sunset />
              ) : (
                <CloudRain />
              )}
              <select
                aria-label="Schoolyard weather"
                value={weather}
                onChange={(e) => {
                  setWeather(e.target.value as Weather);
                  e.target.blur();
                }}
              >
                <option value="morning">Morning sun</option>
                <option value="evening">Golden hour</option>
                <option value="rain">Gentle rain</option>
              </select>
            </label>
          )}
          <button
            title={birds ? "Pause garden birds" : "Play garden birds"}
            aria-label="Garden birds"
            aria-pressed={birds}
            onClick={() => setBirds((on) => !on)}
          >
            <Bird />
          </button>
          <button
            title="Room sounds"
            aria-label="Room sounds"
            aria-pressed={sound}
            onClick={() => api.current?.toggleSound()}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          {room ? (
            <button
              title="Recenter view"
              aria-label="Recenter view"
              onClick={() => api.current?.home()}
            >
              <Compass />
            </button>
          ) : (
            <button
              hidden={!!lab}
              title="Parent notes"
              aria-label="Parent notes"
              onClick={() => setNotes(true)}
            >
              <BookOpen />
            </button>
          )}
          <button
            className="help-button"
            title="How to explore"
            aria-label="How to explore"
            onClick={() => setHelp(true)}
          >
            <CircleHelp />
          </button>
          <a
            className="exit"
            href={roomLink(age, flatMaterial)}
            onClick={() => depart("flat")}
            title="Open the 2D classroom"
            aria-label="Lightweight 2D"
          >
            2D<span>view</span>
          </a>
        </div>
      </header>
      {room &&
        !snapshot.greenhouse &&
        snapshot.meal === undefined &&
        !inspecting &&
        !tour &&
        !presenting &&
        !visitor && (
          <>
            <div
              className="turn-controls"
              role="group"
              aria-label="Move around the room"
            >
              <WalkButton
                direction={1}
                hold={(d) => api.current?.hold(d)}
                step={() => api.current?.step(1)}
              >
                <ChevronUp />
              </WalkButton>
              <button
                className="glass"
                aria-label="Turn left"
                title="Turn left"
                onClick={() => api.current?.turn(-1)}
              >
                <ChevronLeft />
              </button>
              <button
                className="glass"
                aria-label="Turn right"
                title="Turn right"
                onClick={() => api.current?.turn(1)}
              >
                <ChevronRight />
              </button>
              <WalkButton
                direction={-1}
                hold={(d) => api.current?.hold(d)}
                step={() => api.current?.step(-1)}
              >
                <ChevronDown />
              </WalkButton>
            </div>
            <div className="visit-tools glass">
              {adolescent && (
                <button onClick={() => api.current?.interact("upper-link")}>
                  <DoorOpen /> Upstairs hallway
                </button>
              )}
              {place === "hallway" && (
                <>
                  <button
                    onClick={() =>
                      api.current?.visitArts(snapshot.arts ? -2 : -1)
                    }
                  >
                    <DoorOpen />
                    {snapshot.arts ? "Downstairs" : "Creative Arts"}
                  </button>
                  {snapshot.arts && (
                    <select
                      aria-label="Specialty rooms"
                      style={{
                        padding: "10px",
                        color: "inherit",
                        background: "transparent",
                        border: 0,
                        font: "inherit",
                        maxWidth: "165px",
                      }}
                      value=""
                      onChange={(e) => {
                        api.current?.visitArts(Number(e.target.value));
                        e.target.blur();
                      }}
                    >
                      <option value="-3">Upstairs hallway</option>
                      <option value="" disabled>
                        Specialty rooms
                      </option>
                      {studios.map((r, i) => (
                        <option key={r.name} value={i}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  )}
                </>
              )}
              <button
                ref={toursButton}
                aria-label="Guided tours"
                onClick={() => {
                  if (approach) greet("guide");
                  else setTour("menu");
                }}
              >
                <Headphones />
                Guided tours
              </button>
              {bookmark && !approach && (
                <div className="tour-return">
                  {canResume && (
                    <button
                      disabled={changing}
                      title={"Resume tour in " + name}
                      onClick={() => setTour("resume")}
                    >
                      <Footprints /> Resume tour
                    </button>
                  )}
                  <button
                    disabled={changing}
                    title={bookmark.finished ? "Retake tour" : "Restart tour"}
                    aria-label={
                      bookmark.finished ? "Retake tour" : "Restart tour"
                    }
                    onClick={() => setTour("walk")}
                  >
                    <RotateCcw /> {bookmark.finished && "Retake tour"}
                  </button>
                </div>
              )}
              {!campus && (
                <button
                  className="watch-guide"
                  onClick={() => startLesson(roomLessons[age], true)}
                >
                  <Play />
                  Watch a lesson
                </button>
              )}
              {adolescent && (
                <label className="age-picker floor-picker">
                  <Compass /> Sections
                  <select
                    aria-label="Explore the upper floor"
                    value=""
                    onChange={(event) => {
                      const area = upperRooms.find(
                        (item) => item.name === event.target.value,
                      );
                      if (area) {
                        history.replaceState(
                          { pose: area.pose },
                          "",
                          schoolUrl({ age, place: "room" }) +
                            "&section=" +
                            area.id,
                        );
                        api.current?.focus(area.pose);
                      }
                      event.target.blur();
                    }}
                  >
                    <option value="" disabled>
                      Upper floor
                    </option>
                    {upperRooms.map((area) => (
                      <option key={area.name}>{area.name}</option>
                    ))}
                  </select>
                </label>
              )}
              {place === "yard" && (
                <>
                  <button onClick={() => api.current?.greenhouseCare(true)}>
                    <Sprout />
                    Greenhouse
                  </button>
                  {snapshot.inKitchen ? (
                    <button onClick={() => api.current?.meal("start")}>
                      <Sprout /> Garden salad
                    </button>
                  ) : (
                    <button onClick={() => api.current?.kitchenDoor()}>
                      <DoorOpen /> Kitchen
                    </button>
                  )}
                  <button ref={animalButton} onClick={() => visit("rabbits")}>
                    <Rabbit />
                    Rabbit care
                  </button>
                  <button ref={plantButton} onClick={() => visit("planting")}>
                    <Sprout />
                    Planting
                  </button>
                </>
              )}
              {place === "yard" && (
                <button
                  ref={harvestButton}
                  aria-label="Rain harvest"
                  onClick={() => visit("rainwater")}
                >
                  <Trees />
                  Rain harvest
                </button>
              )}
            </div>
            <div className="walk glass">
              <button
                className="mobile-help"
                aria-label="How to explore"
                onClick={() => setHelp(true)}
              >
                <CircleHelp />
              </button>
              <button
                className="passage-link"
                onClick={() =>
                  approach
                    ? api.current?.interact("front-door")
                    : !campus
                      ? api.current?.interact("exit")
                      : visit(place === "hallway" ? "yard" : "hallway")
                }
              >
                {place === "hallway" ? (
                  <>
                    <Trees />
                    Schoolyard
                  </>
                ) : (
                  <>
                    <DoorOpen />
                    Hallway
                  </>
                )}
              </button>
              <a
                className="parents-link"
                href={base + "#/parents?age=" + age}
                onClick={() => depart()}
                aria-label="Parent guide"
              >
                <BookOpen />
                <span>Parent guide</span>
              </a>
              <button className="primary" onClick={() => setLibrary(true)}>
                {campus ? <Map /> : <Library size={18} />}
                {campus
                  ? "School map"
                  : adolescent
                    ? "Projects"
                    : selection.length
                      ? "Materials"
                      : "Room guide"}
              </button>
            </div>
          </>
        )}
      {(shelf || inspecting) && (
        <section
          className="inspector glass"
          aria-label={info.name + " introduction"}
        >
          {inspecting && (
            <button
              className="dismiss"
              aria-label="Close introduction"
              onClick={() => api.current?.dismiss()}
            >
              <X />
            </button>
          )}
          <div>
            <small>{info.ageLabel}</small>
            <h2>{info.name}</h2>
            <p>{info.description}</p>
          </div>
          <div className="buttons">
            {info.narration && (
              <button
                className="secondary"
                aria-pressed={playing}
                onClick={listen}
              >
                <Headphones size={17} />
                {playing ? "Pause" : "Listen"}
              </button>
            )}
            {shelf ? (
              <button
                className="primary"
                onClick={() => api.current?.go("mat")}
              >
                {state.stack.length ? "Resume on the mat" : "Go to the mat"}
                <ArrowRight size={17} />
              </button>
            ) : isTableId(inspecting) ? (
              <button
                className="primary"
                onClick={() => api.current?.beginTable()}
              >
                Take to table <ArrowRight size={17} />
              </button>
            ) : (
              <button
                className="primary"
                onClick={() =>
                  inspecting && api.current?.beginBench(inspecting)
                }
              >
                Take to table <ArrowRight size={17} />
              </button>
            )}
          </div>
          {(shelf || inspecting) && (
            <button
              className="setup-mat"
              onClick={() => {
                const id = inspecting ?? "pink-tower";
                if (isPresentation(id) && presentationFor(id, age))
                  startLesson(id, true);
                else api.current?.watch(id);
              }}
            >
              <Play /> Watch the guide
            </button>
          )}
          {shelf && state.stack.length === 0 && (
            <button
              className="setup-mat"
              onClick={() => api.current?.prepare()}
            >
              Start with a rolled mat <ChevronRight />
            </button>
          )}
          {info.narration && (
            <>
              <audio
                preload="none"
                ref={audio}
                src={base + info.narration.url}
                onPause={() => setPlaying(false)}
                onPlay={() => setPlaying(true)}
              />
              <details>
                <summary>Transcript</summary>
                <p>{info.narration.transcript}</p>
              </details>
            </>
          )}
        </section>
      )}
      {view === "prepare" && cycle && (
        <div className="workspace preparing">
          <div className="message" role="status">
            {workMessage(cycle)}
          </div>
          <div className="actions glass">
            <button
              className="primary"
              aria-disabled={cycle.moving}
              onClick={() => api.current?.carry()}
            >
              {instruction(cycle)}
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      )}
      {(mat || table || bench) && (
        <div className={lab ? "workspace soil" : "workspace"}>
          <div className="message" role="status">
            {demo && (
              <strong className="demonstrator">
                {demonstrator} · {classroomGuides[demonstrator].role}
              </strong>
            )}
            {bench
              ? bench.message
              : table
                ? demo
                  ? "Watch the presentation. Return whenever you’re ready."
                  : complete
                    ? activityContent[table.id].completion
                    : table.message
                : demo
                  ? "Watch how each cube moves into place."
                  : complete
                    ? activityContent[featured].completion
                    : checking
                      ? towerCheck(state)
                      : state.selected
                        ? "Touch the circle to place this cube."
                        : state.stack.length
                          ? "Add another cube or lift the top one."
                          : "Drag a cube to the circle, or tap to pick it up."}
          </div>
          {lab && bench?.complete && (
            <table className="glass">
              <thead>
                <tr>
                  <th>Layer</th>
                  {lab.records.map((i) => (
                    <th key={i}>{samples[i].name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {observations.map((o, i) => (
                  <tr key={i}>
                    <td>{o.particle}</td>
                    {lab.records.map((j) => (
                      <td key={j}>
                        {samples[j].layers[i]} mm · {proportion(j, i)}%
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!demo && bench && (bench.tools.length > 0 || bench.answer) && (
            <div className="actions glass bench-tools">
              {lab && lab.step === 0 && (
                <>
                  <button onClick={() => visit("anatomy-lab")}>Anatomy</button>
                  <button onClick={() => visit("plant-cell")}>
                    Plant cells
                  </button>
                  <button onClick={() => visit("cell-model")}>
                    Cell model
                  </button>
                  <button onClick={() => visit("light")}>
                    Light and growth
                  </button>
                  <button onClick={() => visit("gravity")}>
                    Gravity and growth
                  </button>
                </>
              )}
              {lab && lab.step >= 2 && lab.step < 5 && (
                <label>
                  {lab.mark} mm{" "}
                  <input
                    aria-label="Sediment height"
                    type="range"
                    min={0}
                    max={60}
                    step={5}
                    value={lab.mark}
                    onChange={(e) => lab.set(e.target.valueAsNumber)}
                  />
                </label>
              )}
              {bench.tools.map((tool) =>
                "options" in tool ? (
                  <select
                    key={tool.label}
                    aria-label={tool.label}
                    value={tool.selected}
                    onChange={(e) => tool.choose(Number(e.target.value))}
                  >
                    {tool.options.map((title, i) => (
                      <option key={title} value={i}>
                        {title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <button key={tool.label} onClick={tool.run}>
                    {tool.label}
                  </button>
                ),
              )}
              {bench.answer && (
                <input
                  inputMode="numeric"
                  placeholder="Answer"
                  aria-label="Answer"
                  value={bench.answer.value}
                  onChange={(e) => bench.answer?.set(e.target.value)}
                />
              )}
            </div>
          )}
          {!demo && table?.fabric && (
            <button
              className="primary"
              onClick={() =>
                api.current?.table.fabric({
                  type: table.fabric === "joined" ? "separate" : "join",
                })
              }
            >
              {table.fabric === "joined" ? "Open fabric" : "Join fabric"}
            </button>
          )}
          {!demo && table?.pour?.held && (
            <div className="pour-bar glass">
              <label>
                Tilt{" "}
                <input
                  aria-label="Tilt pitcher"
                  type="range"
                  min="0"
                  max="80"
                  step="1"
                  value={table.pour.tilt}
                  onChange={(e) =>
                    api.current?.table.pour({
                      type: "tilt",
                      angle: e.target.valueAsNumber,
                    })
                  }
                />
              </label>
              {table.pour.tilt > 0 ? (
                <button
                  className="primary"
                  onClick={() =>
                    api.current?.table.pour({ type: "tilt", angle: 0 })
                  }
                >
                  Upright
                </button>
              ) : (
                <button
                  className="secondary"
                  onClick={() => api.current?.table.pour({ type: "return" })}
                >
                  Return pitcher
                </button>
              )}
            </div>
          )}
          {!demo &&
            table?.pour &&
            !table.pour.held &&
            table.pour.spilled > 0 && (
              <button
                className="primary"
                onClick={() => api.current?.table.pour({ type: "wipe" })}
              >
                Wipe tray
              </button>
            )}
          {bench?.id === "plant-cell" && complete && !demo && (
            <button className="primary" onClick={() => visit("cell-model")}>
              Explore the cell model <ArrowRight size={17} />
            </button>
          )}
          {bench?.id === "rainwater" && !demo && (
            <button
              className="primary visit-garden"
              aria-label="Continue in the schoolyard"
              title="Continue in the schoolyard"
              onClick={() => switchProject("yard")}
            >
              <Trees />
              <span>
                <span className="garden-prefix">Continue in the </span>
                schoolyard
              </span>
            </button>
          )}
          <div className="actions glass" ref={actions}>
            <button className="primary" onClick={() => controls?.demo()}>
              {demo ? <ArrowLeft size={16} /> : <Play size={16} />}
              {demo ? "Return to my work" : "Show me"}
            </button>
            {!demo && (
              <>
                {mat && (
                  <button
                    onClick={() => api.current?.undo()}
                    disabled={!state.stack.length}
                    aria-label="Lift the top cube"
                    title="Lift the top cube"
                  >
                    <Undo2 />
                    <span>Lift top</span>
                  </button>
                )}
                <button
                  disabled={complete}
                  aria-label="Check my work"
                  aria-pressed={checking}
                  onClick={() => controls?.check()}
                >
                  <ScanEye />
                  <span>
                    Check<span className="wide"> my work</span>
                  </span>
                </button>
                <button
                  title="Start again"
                  aria-label="Start again"
                  onClick={() => controls?.reset()}
                >
                  <RotateCcw />
                </button>
                {complete && (
                  <button
                    className="primary"
                    onClick={() => {
                      if (cycle?.step === "build") {
                        api.current?.prepare(true);
                        return;
                      }
                      if (bench?.id !== "rainwater") controls?.reset();
                      api.current?.go("room");
                    }}
                  >
                    Put away
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <dialog
        className={point !== null || visitor ? "observation" : undefined}
        ref={dialog}
        onCancel={close}
        aria-labelledby="modal-heading"
      >
        <button className="dismiss" onClick={close} aria-label="Close">
          <X />
        </button>
        <small>
          {visitor
            ? staff[visitor].role.toUpperCase()
            : notes
              ? "PARENT NOTES"
              : "MONTESSORI VIRTUAL ROOM"}
        </small>
        <h2 id="modal-heading">
          {visitor
            ? staff[visitor].title
            : point !== null
              ? places[point].title
              : library
                ? campus
                  ? "School map"
                  : name
                : notes
                  ? (project?.title ?? info.name)
                  : "Exploring the school"}
        </h2>
        {invitation ? (
          <>
            {point !== null && <p>{places[point].description}</p>}
            <p>
              {introduction ? staff[introduction].title + " · " : ""}
              {staff[invitation].invitation}
            </p>
            <button className="staff-voice" onClick={toggleGreeting}>
              {speaking ? (
                <>
                  <VolumeX size={18} /> Pause voice
                </>
              ) : (
                <>
                  <Volume2 size={18} /> Listen
                </>
              )}
            </button>
            <button
              className="primary"
              onClick={() => {
                close();
                if (invitation === "luca") api.current?.beginBench("market");
                else if (invitation === "ella")
                  startLesson("world-puzzle-map", true);
                else api.current?.watch("rainwater");
              }}
            >
              <Play size={16} /> {staff[invitation].action}
            </button>
          </>
        ) : point !== null ? (
          <>
            <p>{places[point].description}</p>
            {places[point].id === "computers" && (
              <button
                className="primary"
                onClick={() => {
                  close();
                  visit("data-plots");
                }}
              >
                Compare plots <ArrowRight size={17} />
              </button>
            )}
            {places[point].id === "music" && (
              <button
                className="primary"
                onClick={() => {
                  close();
                  visit("piano");
                }}
              >
                Play the piano <ArrowRight size={17} />
              </button>
            )}
          </>
        ) : library && campus ? (
          <SchoolMap current={{ age, place }} visit={visit} />
        ) : library ? (
          <div className="catalog">
            {adolescent && (
              <button
                className="primary"
                onClick={() => {
                  close();
                  visit("science-lab");
                }}
              >
                Soil study · 3D
                <ChevronRight />
              </button>
            )}
            {adolescent && (
              <button
                onClick={() => {
                  close();
                  visit("bookshelf");
                }}
              >
                Study library <BookOpen size={17} />
              </button>
            )}
            {adolescent &&
              projectIds.map((id) => (
                <button
                  key={id}
                  onClick={() => {
                    close();
                    visit(id);
                  }}
                >
                  {projects[id].title} · 3D
                  <ChevronRight />
                </button>
              ))}
            <button onClick={() => visit("rabbits")}>
              {adolescent ? "Rabbit care and genetics" : "Visit the rabbits"}{" "}
              <Rabbit />
            </button>
            {(age === "9-12y" || adolescent) && (
              <button onClick={() => visit("planting")}>
                School garden <Sprout />
              </button>
            )}
            {environment.guide && (
              <>
                <details>
                  <summary>About this room</summary>
                  <p>{environment.guide.introduction}</p>
                </details>
                {places.map((p, i) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      close();
                      visit(`guide-${i}`);
                    }}
                  >
                    {i + 1}. {p.title}
                    <ChevronRight />
                  </button>
                ))}
              </>
            )}
            {selection.length > 0 && <p>3D activities</p>}
            {selection.map((id) => (
              <button
                key={id}
                onClick={() => {
                  close();
                  api.current?.inspect(id);
                }}
              >
                {content[id].name}
                <ChevronRight size={18} />
              </button>
            ))}
          </div>
        ) : notes && project ? (
          <>
            <p>{project.brief}</p>
            <p>{project.note}</p>
            <p>
              Illustrative adolescent project. Educational draft awaiting
              review.
            </p>
          </>
        ) : notes ? (
          <>
            <p>{info.purpose}</p>
            <p>{info.adultNote}</p>
            <p>{info.controlOfError}</p>
            <p>Educational draft awaiting educator review.</p>
          </>
        ) : (
          <>
            <p>
              Drag or swipe with two fingers on a trackpad to look around. Use
              the arrow buttons to walk and turn. Tap the floor to walk or a
              marker to explore.
            </p>
            <p>
              {approach
                ? `Walk up the path to enter the school. Tap ${tourHost} for a tour, a lesson or common parent questions.`
                : campus
                  ? "Go through a classroom door or walk outside to the schoolyard. The school map takes you straight to a room."
                  : "Use the door behind you or choose Hallway to visit another room or the schoolyard."}
            </p>
            <p>Hold a walking arrow to keep moving.</p>
            <p>
              Use the bird for garden sounds and the speaker for footsteps,
              doors and materials.
            </p>
            {adolescent && (
              <p>
                Use Sections to visit the study, science lab, computer workspace
                or music room upstairs.
              </p>
            )}
            {place === "yard" && (
              <p>
                Use the weather icon to see morning sun, golden hour or gentle
                rain. In Rain harvest, choose Run shower to collect water.
              </p>
            )}
            {mat && (
              <p>
                Drag a cube to the circle, or tap both in turn. Tap the top cube
                to lift it.
              </p>
            )}
            <details>
              <summary>Keyboard controls</summary>
              <p>
                Use ↑ and ↓ to walk forward and backward. Use ← and → to turn. W
                and S also walk, and A and D step sideways. Use Tab and Enter to
                select. Escape returns to the room.
              </p>
            </details>
            {help && room && !inspecting && (
              <>
                <AboutCredits />
                <ProjectLink />
              </>
            )}
          </>
        )}
        {!library && !visitor && (
          <button className="primary" onClick={close}>
            Continue <ArrowRight size={16} />
          </button>
        )}
      </dialog>
    </main>
  );
}
export function openSchool(ready: () => void) {
  const root = document.getElementById("root")!;
  root.inert = true;
  const finishOpening = () => {
    root.inert = false;
    ready();
  };
  createRoot(root).render(<Classroom finishOpening={finishOpening} />);
}
