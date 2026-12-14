import { isTableId } from "./table";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  Compass,
  Headphones,
  Library,
  Move,
  Play,
  RotateCcw,
  ScanEye,
  Undo2,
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
const selection = [
  featured,
  "cylinder-blocks",
  "color-tablets",
  "broad-stair",
  "red-rods",
  "transferring",
  "pouring",
  "dressing-frame",
  "table-setting",
] as const;
const start: Snapshot = {
  table: null,
  view: "room",
  inspecting: null,
  state: initialState(),
  demo: false,
  checking: false,
  sound: false,
};
const base = import.meta.env.BASE_URL;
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

function Preview() {
  const surface = useRef<HTMLCanvasElement>(null),
    overlay = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof enterRoom> | null>(null);
  const [snapshot, update] = useState(start);
  const [error, setError] = useState(false);
  const [help, setHelp] = useState(false),
    [notes, setNotes] = useState(false);
  const [library, setLibrary] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const { view, state, inspecting, sound, table } = snapshot;
  const { demo, checking } = table ?? snapshot;
  const room = view === "room",
    shelf = view === "shelf",
    mat = view === "mat";
  const complete = table?.complete ?? isComplete(state);
  const info = content[inspecting ?? table?.id ?? featured];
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
      );
    } catch (e) {
      console.error(e);
      finishOpening();
      setError(true);
    }
    return () => api.current?.dispose();
  }, []);
  useEffect(() => {
    api.current?.pause(help || notes || library);
    if (help || notes || library) dialog.current?.showModal();
    else dialog.current?.close();
  }, [help, notes, library]);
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
    setLibrary(false);
    setHelp(false);
    setNotes(false);
  }
  if (error)
    return (
      <main className="failed">
        <h1>The 3D preview needs WebGL.</h1>
        <a href={base + "#/activity/pink-tower?age=3-6y"}>
          Explore the Pink Tower in 2D
        </a>
      </main>
    );
  return (
    <main className={"experience " + view}>
      <canvas
        ref={surface}
        aria-label="Children’s House 3D walkthrough"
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
              aria-label="Return to the room"
              onClick={() => api.current?.go("room")}
            >
              <ArrowLeft size={22} />
            </button>
          )}
          <div>
            <small>
              {room
                ? "MONTESSORI  /  3–6 YEARS"
                : table?.id === "pouring" || table?.id === "dressing-frame"
                  ? "PRACTICAL LIFE"
                  : "SENSORIAL"}
            </small>
            <h1>{room ? "Children’s House" : info.name}</h1>
          </div>
        </div>
        <div className="tools glass" role="group" aria-label="Preview controls">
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
              title="Parent notes"
              aria-label="Parent notes"
              onClick={() => setNotes(true)}
            >
              <BookOpen />
            </button>
          )}
          <button
            title="How to explore"
            aria-label="How to explore"
            onClick={() => setHelp(true)}
          >
            <CircleHelp />
          </button>
          <a
            className="exit"
            href={base + "#/room/3-6y"}
            title="Exit to the main app"
            aria-label="Exit to the main app"
          >
            <X />
          </a>
        </div>
      </header>
      {room && !inspecting && (
        <div className="walk glass">
          <Move size={18} />
          <span>Drag to look around</span>
          <i />
          <span>Tap the floor to walk</span>
          <div className="keys">
            <kbd>W</kbd>
            <kbd>A</kbd>
            <kbd>S</kbd>
            <kbd>D</kbd>
          </div>
          <button className="primary" onClick={() => setLibrary(true)}>
            <Library size={18} /> Materials
          </button>
        </div>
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
            <small>{inspecting ? "MEET THE MATERIAL" : "AT THE SHELF"}</small>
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
              <a
                className="primary"
                href={base + "#/material/" + inspecting + "?age=3-6y"}
              >
                Open in app <ArrowRight size={17} />
              </a>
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
      {(mat || table) && (
        <div className="workspace">
          <div className="message" role="status">
            {table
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
            <button
              className="primary"
              onClick={() => (table ? api.current?.table : api.current)?.demo()}
            >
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
                  onClick={() =>
                    (table ? api.current?.table : api.current)?.check()
                  }
                >
                  <ScanEye />
                  <span>
                    Check<span className="wide"> my work</span>
                  </span>
                </button>
                <button
                  title="Start again"
                  aria-label="Start again"
                  onClick={() =>
                    (table ? api.current?.table : api.current)?.reset()
                  }
                >
                  <RotateCcw />
                </button>
                {complete && (
                  <button
                    className="primary"
                    onClick={() => {
                      (table ? api.current?.table : api.current)?.reset();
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
      <dialog ref={dialog} onCancel={close} aria-labelledby="modal-heading">
        <button className="dismiss" onClick={close} aria-label="Close">
          <X />
        </button>
        <small>{notes ? "PARENT NOTES" : "IMMERSIVE PREVIEW"}</small>
        <h2 id="modal-heading">
          {library
            ? "Choose a material"
            : notes
              ? info.name
              : "Exploring the room"}
        </h2>
        {library ? (
          <div className="catalog">
            <p>Work in this room</p>
            {selection
              .filter((id) => id === featured || isTableId(id))
              .map((id) => (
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
            <p>Explore in the main app</p>
            {selection
              .filter((id) => id !== featured && !isTableId(id))
              .map((id) => (
                <a key={id} href={base + "#/material/" + id + "?age=3-6y"}>
                  {content[id].name}
                  <ArrowRight size={18} />
                </a>
              ))}
          </div>
        ) : notes ? (
          <>
            <p>{info.purpose}</p>
            <p>{info.adultNote}</p>
            <p>{info.controlOfError}</p>
            <p>
              Educational draft. This preview simplifies carrying the material
              between the shelf and the work area.
            </p>
          </>
        ) : (
          <>
            <p>
              Drag to look around. Tap open floor to walk, or use WASD. The
              arrow keys move you forward, backward and turn you.
            </p>
            <p>
              Build the Pink Tower on the mat. At the table, try Cylinder
              Blocks, Color Tablets, Pouring or the Dressing Frame. The other
              markers link to activities in the main app.
            </p>
            <p>
              On the mat, drag a cube into position or tap it and then the
              circle. Tap the top cube to lift it back. Drag empty space to
              inspect the edges.
            </p>
            <p>
              Use Tab and Enter to select pieces. Backspace lifts the top cube.
              Escape returns to the room.
            </p>
            <p>
              Leaving the table returns the pieces to the shelf. Room sounds are
              optional.
            </p>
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
createRoot(document.getElementById("root")!).render(<Preview />);
