import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useState,
  useEffect,
  useRef,
} from "react";
import type { ReactNode } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Compass,
  Flower2,
  Leaf,
  Maximize2,
  Move,
  RotateCcw,
  Sprout,
  X,
} from "lucide-react";
import { materials, rooms, materialsForRoom } from "./content/materials";
import { content } from "./content/en/materials";
import type { AvailableAgeGroup } from "./content/materials";
import type { Area, MaterialId } from "./domain/material";
import type { ProgressEvent } from "./domain/activity";
import MaterialArt from "./components/MaterialArt";
import ParentGuide from "./components/ParentGuide";
import ActivityBoundary from "./components/ActivityBoundary";
import { useLocation } from "./navigation/useLocation";
import { materialLocation } from "./navigation/location";
import MaterialPanel from "./components/MaterialPanel";
import { activityRegistry, hasActivity } from "./activities/registry";
const RoomRenderer = lazy(() => import("./room/RoomRenderer"));
const areas: ("All materials" | Area)[] = [
  "All materials",
  "Practical Life",
  "Sensorial",
  "Language",
  "Mathematics",
  "Culture",
  "Art",
  "Grace and Courtesy",
];
class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="room-fallback">
        <Leaf size={32} />
        <p>The room preview is unavailable on this device.</p>
        <p>All materials are accessible in the collection below.</p>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function App() {
  const [location, navigate] = useLocation();
  const [area, setArea] = useState<(typeof areas)[number]>("All materials");
  const [resetKey, setResetKey] = useState(0),
    [expanded, setExpanded] = useState(false),
    [about, setAbout] = useState(false);
  const age = location.age,
    room = rooms[age];
  const scene =
    room.scenes.find((candidate) => candidate.id === location.scene) ??
    room.scenes[0];
  const selected =
    location.kind === "material" ? (location.material ?? null) : null;
  const activity =
    location.kind === "activity" ? (location.material ?? null) : null;
  const returnToRoom = (replace = false) =>
    navigate({ kind: "room", age, scene: scene.id }, replace);
  const setSelected = (id: MaterialId | null) =>
    id
      ? navigate(materialLocation(id, "material", age, scene.id))
      : returnToRoom(true);
  const previous = useRef(location);
  useEffect(() => {
    const before = previous.current;
    previous.current = location;
    if (
      location.kind === "room" &&
      (before.kind === "activity" || before.kind === "parents")
    ) {
      requestAnimationFrame(() => {
        const card =
          before.material &&
          document.querySelector<HTMLButtonElement>(
            `.material-card.${before.material}`,
          );
        (
          card || document.querySelector<HTMLHeadingElement>("main h1")
        )?.focus();
      });
    }
    setAbout(false);
  }, [location]);
  const roomMaterials = materialsForRoom(room);
  const sceneScoped = scene.id !== room.defaultSceneId;
  const sceneMaterialIds = new Set(scene.placements.map((p) => p.materialId));
  const collection = sceneScoped
    ? roomMaterials.filter((m) => sceneMaterialIds.has(m.id))
    : roomMaterials;
  const collectionMaterials = collection.filter(
    (m) => area === "All materials" || m.area === area,
  );
  useEffect(() => {
    if (area !== "All materials" && !collection.some((m) => m.area === area)) {
      setArea("All materials");
    }
  }, [age, scene.id, area]);
  const roomAreaNames = new Set(roomMaterials.map((material) => material.area));
  const visibleAreas = areas.filter(
    (candidate) =>
      candidate === "All materials" || roomAreaNames.has(candidate),
  );
  const [, setEvents] = useState<ProgressEvent[]>([]);
  const onProgress = useCallback(
    (event: ProgressEvent) =>
      setEvents((events) => [...events.slice(-99), event]),
    [],
  );
  const material = materials.find((m) => m.id === selected),
    ActiveActivity =
      activity && hasActivity(activity) ? activityRegistry[activity] : null;
  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          const main = document.getElementById("main");
          if (main) {
            main.tabIndex = -1;
            main.focus();
            main.scrollIntoView({ block: "start" });
          }
        }}
      >
        Skip to content
      </a>
      <header className="site-header">
        <a
          className="brand"
          href={import.meta.env.BASE_URL}
          onClick={(event) => {
            if (
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey
            )
              return;
            event.preventDefault();
            navigate({ kind: "room", age, scene: room.defaultSceneId });
            setArea("All materials");
            window.scrollTo(0, 0);
          }}
          aria-label="Montessori Virtual Room home"
        >
          <img
            className="brand-mark"
            src={`${import.meta.env.BASE_URL}brand/mark.svg`}
            alt=""
            width="48"
            height="48"
          />
          <span>
            Montessori Virtual Room
            <span className="brand-subtitle">EXPLORE. PRACTICE. DISCOVER.</span>
          </span>
        </a>
        <nav aria-label="Main navigation">
          <button
            className={
              location.kind !== "parents" && !about
                ? "nav-link active"
                : "nav-link"
            }
            onClick={() => {
              returnToRoom();
              setAbout(false);
            }}
          >
            The classroom
          </button>
          <button className="nav-link" onClick={() => setAbout(!about)}>
            Our approach
          </button>
          <span className="nav-divider" />
          <button
            className={
              location.kind === "parents"
                ? "nav-link guide-link active"
                : "nav-link guide-link"
            }
            onClick={() => {
              navigate({ kind: "parents", age, scene: scene.id });
            }}
          >
            <BookOpen size={16} /> A guide for grown-ups
          </button>
        </nav>
      </header>
      {about && (
        <aside className="approach-note">
          <div>
            <p className="eyebrow">LEARNING THROUGH DOING</p>
            <h2>A little space for independent discovery.</h2>
            <p>
              Open to everyone, with no account needed. This digital room
              introduces Montessori materials through quiet, purposeful
              activities. Give the learner time to notice and try again. Open
              any material’s parent & educator notes for its purpose and
              presentation.
            </p>
            <p>
              These early educational drafts await educator review. Virtual
              exploration complements the weight, texture, movement, and
              relationships of a real classroom.
            </p>
          </div>
          <button
            className="icon-button"
            aria-label="Close approach"
            onClick={() => setAbout(false)}
          >
            <X size={20} />
          </button>
        </aside>
      )}
      {location.kind === "parents" ? (
        <ParentGuide
          onBack={() => returnToRoom()}
          onSelect={(id) => setSelected(id)}
        />
      ) : ActiveActivity ? (
        <div id="main">
          <ActivityBoundary key={activity} onExit={() => returnToRoom()}>
            <Suspense fallback={<p className="loading">Preparing your mat…</p>}>
              <ActiveActivity
                onExit={() => returnToRoom()}
                onProgress={onProgress}
              />
            </Suspense>
          </ActivityBoundary>
        </div>
      ) : (
        <main id="main">
          <section className="intro">
            <div>
              <p className="eyebrow">
                <span /> SMALL DISCOVERIES. MEANINGFUL GROWTH.
              </p>
              <h1 tabIndex={-1}>A room for curiosity.</h1>
              <p>{room.introduction}</p>
            </div>
            <div className="age-control">
              <label htmlFor="age-group">YOUR LEARNING ENVIRONMENT</label>
              <div className="age-select">
                <Sprout size={20} />
                <select
                  id="age-group"
                  value={age}
                  onChange={(e) => {
                    const nextAge = e.target.value as AvailableAgeGroup;
                    navigate({
                      kind: "room",
                      age: nextAge,
                      scene: rooms[nextAge].defaultSceneId,
                    });
                    setArea("All materials");
                    setResetKey((k) => k + 1);
                  }}
                >
                  {Object.entries(rooms).map(([id, environment]) => (
                    <option key={id} value={id}>
                      {environment.name} · {environment.ageLabel}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </div>
              {age === "3-6y" && (
                <a
                  className="walkthrough-link"
                  href={import.meta.env.BASE_URL + "walkthrough/"}
                >
                  <Compass size={19} aria-hidden="true" />
                  Walk through the 3D classroom
                  <ArrowUpRight size={17} aria-hidden="true" />
                </a>
              )}
            </div>
          </section>
          <section
            className={`room-section ${expanded ? "expanded" : ""}`}
            aria-label="Interactive Montessori classroom"
          >
            <div className="room-topline">
              <span className="room-label">
                <span /> {scene.name.toUpperCase()}
              </span>
              <span className="room-caption">{scene.description}</span>
            </div>
            {room.scenes.length > 1 && (
              <div className="room-scene-navigation">
                <span>Explore this environment</span>
                <div role="group" aria-label="Classroom views">
                  {room.scenes.map((candidate) => (
                    <button
                      key={candidate.id}
                      type="button"
                      aria-pressed={candidate.id === scene.id}
                      onClick={() => {
                        navigate({ kind: "room", age, scene: candidate.id });
                        setArea("All materials");
                        setResetKey((key) => key + 1);
                      }}
                    >
                      {candidate.shortName}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="room-canvas">
              <SceneBoundary>
                <Suspense
                  fallback={
                    <div className="room-fallback">
                      <Sprout size={28} />
                      <p>Preparing the classroom…</p>
                    </div>
                  }
                >
                  <RoomRenderer
                    scene={scene}
                    onSelect={setSelected}
                    resetKey={resetKey}
                  />
                </Suspense>
              </SceneBoundary>
            </div>
            <div className="room-bottom">
              <span className="room-instructions">
                <Move size={15} /> Drag to look around <span>·</span>{" "}
                {room.guide
                  ? "Select a material or a numbered place"
                  : "Select a material to explore"}
              </span>
              <div className="room-controls">
                <button
                  className="icon-button"
                  aria-label="Reset room view"
                  onClick={() => setResetKey((k) => k + 1)}
                >
                  <RotateCcw size={17} />
                </button>
                <button
                  className="icon-button"
                  aria-label={
                    expanded ? "Reduce room view" : "Expand room view"
                  }
                  aria-pressed={expanded}
                  onClick={() => setExpanded(!expanded)}
                >
                  {expanded ? <X size={18} /> : <Maximize2 size={17} />}
                </button>
              </div>
            </div>
            <button
              className="room-discover"
              onClick={() =>
                scrollTo(
                  roomMaterials.length ? "materials" : "environment-guide",
                )
              }
            >
              <Compass size={18} /> Find your first discovery{" "}
              <ArrowDown size={15} />
            </button>
          </section>
          {age === "18m-3y" && (
            <div
              className="toddler-room-features"
              aria-label="Toddler environment features"
            >
              <span>SPACE TO MOVE</span>
              <span>CHILD-HEIGHT MIRROR</span>
              <span>QUIET READING NOOK</span>
              <span>EVERYDAY CARE</span>
            </div>
          )}
          {room.guide && (
            <section
              className="environment-guide"
              id="environment-guide"
              key={room.id}
            >
              <p className="eyebrow">{room.guide.audience}</p>
              <h2>Inside {room.name.replace(/^The /, "the ")}</h2>
              <p className="environment-introduction">
                {room.guide.introduction}
              </p>
              <div className="environment-points">
                {room.guide.points.map((point, index) => (
                  <details id={`environment-${point.id}`} key={point.id}>
                    <summary>
                      <span>{index + 1}</span>
                      {point.title}
                    </summary>
                    <p>{point.description}</p>
                  </details>
                ))}
              </div>
              <p className="environment-footnote">
                Illustrative environment tour · educational draft awaiting
                educator review.{" "}
                {roomMaterials.length > 0
                  ? "Explore the available materials below; readiness matters more than age labels."
                  : "This environment currently offers an explanatory tour."}
              </p>
              <div className="environment-sources">
                {room.guide.sources.map((source) => (
                  <a
                    key={source.url}
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {source.title} ↗
                  </a>
                ))}
              </div>
            </section>
          )}
          {roomMaterials.length > 0 && (
            <section className="materials-section" id="materials">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">FOLLOW YOUR CURIOSITY</p>
                  <h2>A shelf full of possibilities.</h2>
                </div>
                <p>
                  Each material has a purpose.
                  <br />
                  Each discovery begins with you.
                </p>
              </div>
              {sceneScoped && (
                <div className="room-collection-heading">
                  <p>Materials in {scene.name.replace(/^The /, "the ")}</p>
                  <button
                    className="text-button"
                    onClick={() => {
                      navigate({
                        kind: "room",
                        age,
                        scene: room.defaultSceneId,
                      });
                      setArea("All materials");
                    }}
                  >
                    Show all materials
                  </button>
                </div>
              )}
              <div
                className="material-filters"
                aria-label="Filter materials by classroom area"
              >
                {visibleAreas.map((a) => (
                  <button
                    key={a}
                    aria-pressed={a === area}
                    className={a === area ? "filter active" : "filter"}
                    onClick={() => {
                      setArea(a);
                      if (sceneScoped)
                        navigate({
                          kind: "room",
                          age,
                          scene: room.defaultSceneId,
                        });
                    }}
                  >
                    {a}
                  </button>
                ))}
                <span className="collection-count">
                  {collectionMaterials.length} materials to discover
                </span>
              </div>
              <div
                className={`material-grid ${age === "18m-3y" ? "toddler-material-grid" : ""}`}
              >
                {collectionMaterials.map((m) => (
                  <button
                    className={`material-card ${m.id}`}
                    key={m.id}
                    onClick={() => setSelected(m.id)}
                  >
                    <div className="card-art">
                      <MaterialArt id={m.id} />
                      {hasActivity(m.activityId) && (
                        <span
                          className="available-dot"
                          title="Interactive activity available"
                        />
                      )}
                    </div>
                    <div className="card-content">
                      <p className="card-area">{m.area}</p>
                      <div className="card-title">
                        <h3>{content[m.id].name}</h3>
                        <ArrowUpRight size={17} />
                      </div>
                      <p className="card-description">
                        {content[m.id].description}
                      </p>
                      <span className="card-age">
                        {content[m.id].ageLabel}
                        <span>·</span>
                        {hasActivity(m.activityId)
                          ? "Explore & practice"
                          : "Meet the material"}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
              {area !== "All materials" &&
                !roomMaterials.some((m) => m.area === area) && (
                  <div className="empty-area">
                    <BookOpen size={28} />
                    <h3>This shelf is still taking shape.</h3>
                    <p>
                      {area} materials will join the classroom in a future
                      chapter.
                    </p>
                    <button
                      className="text-button"
                      onClick={() => setArea("All materials")}
                    >
                      Explore the current collection <ArrowUpRight size={16} />
                    </button>
                  </div>
                )}
            </section>
          )}
          <section className="philosophy">
            <Flower2 size={34} strokeWidth={1} />
            <div>
              <h3>Less hurry. More wonder.</h3>
              <p>
                No scores. No rush. Just space to explore, practice, and
                discover at your own pace.
              </p>
            </div>
            <span className="philosophy-end">
              Space to explore.
              <br />
              And growing minds.
            </span>
          </section>
        </main>
      )}
      <footer>
        <span className="footer-brand">
          <img
            className="footer-mark"
            src={`${import.meta.env.BASE_URL}brand/mark.svg`}
            alt=""
            width="28"
            height="28"
          />{" "}
          Montessori Virtual Room
        </span>
        <p>A free Montessori resource for families and educators.</p>
        <button
          className="text-button"
          onClick={() => navigate({ kind: "parents", age, scene: scene.id })}
        >
          A guide for grown-ups
        </button>
        <span>EXPLORE AT YOUR OWN PACE</span>
      </footer>
      {material && (
        <MaterialPanel
          key={material.id}
          material={material}
          onSelectRelated={setSelected}
          onClose={() => setSelected(null)}
          onStart={() => {
            navigate(materialLocation(material.id, "activity", age, scene.id));
            window.scrollTo(0, 0);
          }}
        />
      )}
    </>
  );
}
