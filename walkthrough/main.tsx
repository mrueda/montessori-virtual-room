import { isProject, projectIds, projects } from "../src/content/en/community";
import { rememberView } from "../src/navigation/roomView";
import { rooms, materialsForRoom } from "../src/content/materials";
import type { AvailableAgeGroup } from "../src/content/materials";
import type { PointId } from "./room";
import {
  observations,
  samples,
  proportion,
} from "../src/activities/soil-study/model";
import { isTableId } from "./table";
import { useEffect, useRef, useState } from "react";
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
  Headphones,
  Library,
  PanelsTopLeft,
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
const requested = new URLSearchParams(location.search).get("age");
const age: AvailableAgeGroup =
  requested && Object.hasOwn(rooms, requested)
    ? (requested as AvailableAgeGroup)
    : "3-6y";
const environment = rooms[age];
const selection = materialsForRoom(environment).map((m) => m.id);
const places = environment.guide?.points ?? [];
const adolescent = age === "12-18y";
const name = environment.name.replace(/^The /, "");
document.title = name + " · Montessori Virtual Room";
const start: Snapshot = {
  bench: null,
  table: null,
  view: "room",
  inspecting: null,
  state: initialState(),
  demo: false,
  checking: false,
  sound: false,
};
const base = import.meta.env.BASE_URL;
const back = base + "#/room/" + age;
const opening = document.getElementById("opening");
if (opening) {
  opening.querySelector("[role=status]")!.textContent =
    "Opening " + environment.name + "…";
  const link = opening.querySelector("a")!;
  link.href = back;
  link.textContent = "Open 2D view";
  link.onclick = () => rememberView("flat");
}
function finishOpening() {
  document.getElementById("opening")?.remove();
}

// Keep optional web fonts off the path to the first interactive frame.
if (location.protocol !== "file:") {
  const fonts = document.createElement("link");
  fonts.rel = "stylesheet";
  fonts.href =
    "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;450;500;550;600;650;700&family=Libre+Caslon+Display&display=swap";
  document.head.append(fonts);
}

function Classroom() {
  const surface = useRef<HTMLCanvasElement>(null),
    overlay = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof enterRoom> | null>(null);
  const [point, setPoint] = useState<number | null>(null);
  function visit(id: PointId) {
    if (id === "science-lab" || isProject(id)) api.current?.beginBench(id);
    else if (id.startsWith("guide-")) {
      const index = Number(id.slice(6));
      api.current?.lookAtPoint(index);
      setPoint(index);
    } else {
      const material = selection.find((item) => item === id);
      if (material) api.current?.inspect(material);
    }
  }
  const [snapshot, update] = useState(start);

  const [help, setHelp] = useState(false),
    [notes, setNotes] = useState(false);
  const [library, setLibrary] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const garden = useRef<HTMLAudioElement>(null);
  const [birds, setBirds] = useState(false);
  useEffect(() => {
    const track = garden.current!;
    function sync() {
      if (!birds || playing || document.hidden) {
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
  }, [birds, playing]);
  const { view, state, inspecting, sound, table, bench } = snapshot;
  const lab = bench?.lab;
  const project = bench && isProject(bench.id) ? projects[bench.id] : null;
  const controls = bench
    ? api.current?.bench
    : table
      ? api.current?.table
      : api.current;
  const { demo, checking } = bench ?? table ?? snapshot;
  const room = view === "room",
    shelf = view === "shelf",
    mat = view === "mat";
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
    try {
      api.current = enterRoom(
        surface.current!,
        overlay.current!,
        update,
        finishOpening,
        age,
        visit,
      );
    } catch (e) {
      console.error(e);
      finishOpening();
      rememberView("flat");
      location.replace(back);
    }
    return () => api.current?.dispose();
  }, []);
  useEffect(() => {
    api.current?.pause(help || notes || library || point !== null);
    if (help || notes || library || point !== null) dialog.current?.showModal();
    else dialog.current?.close();
  }, [help, notes, library, point]);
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
    if (point !== null) api.current?.endLook();
    setPoint(null);
    setLibrary(false);
    setHelp(false);
    setNotes(false);
  }
  return (
    <main className={"experience " + view}>
      <audio ref={garden} preload="none" loop src={base + "audio/garden.mp3"} />
      <canvas
        ref={surface}
        aria-label={name + " 3D walkthrough"}
        tabIndex={0}
      />
      <div className="overlays" ref={overlay}>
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
            .filter((id) => id === "market" || id === "rainwater")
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
      <header>
        <div className="identity glass">
          {room ? (
            <img src={base + "brand/mark.svg"} alt="" />
          ) : (
            <button
              className="back"
              title="Return to the room"
              aria-label={lab ? "Close science lab" : "Return to the room"}
              onClick={() => api.current?.go("room")}
            >
              <ArrowLeft size={22} />
            </button>
          )}
          <div>
            <small>
              {room
                ? "MONTESSORI  ·  " + environment.ageLabel.toUpperCase()
                : bench
                  ? project
                    ? project.area.toUpperCase()
                    : lab
                      ? "SCIENCE LAB"
                      : materialsForRoom(environment)
                          .find((m) => m.id === bench.id)
                          ?.area.toUpperCase()
                  : table?.id === "pouring" || table?.id === "dressing-frame"
                    ? "PRACTICAL LIFE"
                    : "SENSORIAL"}
            </small>
            <h1>
              {room ? (
                <label className="age-picker">
                  {name} <ChevronDown aria-hidden="true" />
                  <select
                    aria-label="Change classroom"
                    value={age}
                    onChange={(event) =>
                      location.assign("?age=" + event.target.value)
                    }
                  >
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
          role="group"
          aria-label="Classroom controls"
        >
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
            href={back}
            onClick={() => rememberView("overview")}
            title="Classroom overview"
            aria-label="Classroom overview"
          >
            <PanelsTopLeft />
            <span>Overview</span>
          </a>
        </div>
      </header>
      {room && !inspecting && (
        <>
          <div
            className="turn-controls"
            role="group"
            aria-label="Move around the room"
          >
            <button
              className="glass"
              aria-label="Walk forward"
              title="Walk forward (↑)"
              onClick={() => api.current?.step(1)}
            >
              <ChevronUp />
            </button>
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
            <button
              className="glass"
              aria-label="Walk backward"
              title="Walk backward (↓)"
              onClick={() => api.current?.step(-1)}
            >
              <ChevronDown />
            </button>
          </div>
          <div className="walk glass">
            <button
              className="mobile-help"
              aria-label="How to explore"
              onClick={() => setHelp(true)}
            >
              <CircleHelp />
            </button>
            <a
              className="flat-link"
              href={back}
              onClick={() => rememberView("flat")}
              aria-label="Lightweight 2D"
            >
              2D view
            </a>
            <a
              className="parents-link"
              href={base + "#/parents?age=" + age}
              aria-label="Parent guide"
            >
              <BookOpen />
              <span>Parent guide</span>
            </a>
            <button className="primary" onClick={() => setLibrary(true)}>
              <Library size={18} />{" "}
              {adolescent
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
      {(mat || table || bench) && (
        <div className={lab ? "workspace soil" : "workspace"}>
          <div className="message" role="status">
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
              {bench.tools.map((tool) => (
                <button key={tool.label} onClick={tool.run}>
                  {tool.label}
                </button>
              ))}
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
                      controls?.reset();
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
        className={point !== null ? "observation" : undefined}
        ref={dialog}
        onCancel={close}
        aria-labelledby="modal-heading"
      >
        <button className="dismiss" onClick={close} aria-label="Close">
          <X />
        </button>
        <small>{notes ? "PARENT NOTES" : "MONTESSORI VIRTUAL ROOM"}</small>
        <h2 id="modal-heading">
          {point !== null
            ? places[point].title
            : library
              ? name
              : notes
                ? (project?.title ?? info.name)
                : "Exploring the room"}
        </h2>
        {point !== null ? (
          <p>{places[point].description}</p>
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
            <p>Choose the room name to change age groups.</p>
            <p>
              Use the bird for garden sounds and the speaker for movement
              sounds.
            </p>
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
          </>
        )}
        {!library && (
          <button className="primary" onClick={close}>
            Continue <ArrowRight size={16} />
          </button>
        )}
      </dialog>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Classroom />);
