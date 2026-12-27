import { DataPlots } from "./activities/data-plots/DataPlots";
import { Community } from "./activities/community/Community";
import {
  startFlat,
  rememberView,
  walkthroughLink,
} from "./navigation/roomView";
import SoilStudy from "./activities/soil-study/SoilStudy";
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
  DoorOpen,
  PanelsTopLeft,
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
import ProjectLink from "./components/ProjectLink";
import AboutCredits from "./components/AboutCredits";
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
  const [plotting, setPlotting] = useState(false);
  const [lab, setLab] = useState(false);
  const [flat, setFlat] = useState(startFlat);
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
  const aboutButton = useRef<HTMLButtonElement>(null);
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
  const sceneScoped = !flat && scene.id !== room.defaultSceneId;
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
      <header
        className={ActiveActivity ? "site-header" : "site-header browsing"}
      >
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
          <span>Montessori Virtual Room</span>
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
            Classroom
          </button>
          <button
            className={about ? "nav-link active" : "nav-link"}
            ref={aboutButton}
            aria-expanded={about}
            aria-controls={about ? "about-panel" : undefined}
            onClick={() => {
              if (!about) window.scrollTo(0, 0);
              setAbout(!about);
            }}
          >
            About
          </button>
          <span className="nav-divider" />
          <button
            className={
              location.kind === "parents" && !about
                ? "nav-link guide-link active"
                : "nav-link guide-link"
            }
            onClick={() => {
              navigate({ kind: "parents", age, scene: scene.id });
            }}
          >
            <BookOpen size={16} /> Parent guide
          </button>
        </nav>
        <a
          className="walkthrough-link"
          href={walkthroughLink(age) + "&resume=1"}
          title="Walk through the 3D classroom"
        >
          <DoorOpen size={20} aria-hidden="true" />
          {ActiveActivity ? "3D classroom" : "Back to 3D"}
        </a>
      </header>
      {about && (
        <aside className="approach-note" id="about-panel" aria-label="About">
          <div>
            <h2>Our approach</h2>
            <p>
              Choose a material and try it at your own pace. The parent notes
              explain its purpose and how a guide presents it.
            </p>
            <p>
              These activities are free and await educator review. A screen
              can’t convey the weight or texture of real materials.
            </p>
            <AboutCredits />
          </div>
          <button
            className="icon-button"
            aria-label="Close approach"
            onClick={() => {
              setAbout(false);
              aboutButton.current?.focus();
            }}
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
                age={age}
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
              <p className="eyebrow">{flat ? "2D view" : "Room overview"}</p>
              <h1 tabIndex={-1}>{room.name}</h1>
            </div>
            <div className="age-control">
              <div className="age-select">
                <Sprout size={20} />
                <select
                  id="age-group"
                  aria-label="Change classroom"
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
              <button
                className="room-preview-toggle"
                onClick={() => {
                  setFlat(!flat);
                  setExpanded(false);
                  rememberView(flat ? "overview" : "flat");
                }}
              >
                <PanelsTopLeft size={17} aria-hidden="true" />
                {flat ? "Show room overview" : "Lightweight 2D"}
              </button>
            </div>
          </section>
          {age === "12-18y" && (
            <div className="lab-entry">
              <div>
                <p className="eyebrow">SCIENCE LAB</p>
                <h2>Soil, plants and human biology</h2>
              </div>
              <button className="primary-button" onClick={() => setLab(true)}>
                Start soil study <ArrowUpRight size={17} />
              </button>
              <Community lab />
              {lab && <SoilStudy onClose={() => setLab(false)} />}
            </div>
          )}
          {age === "12-18y" && <Community />}
          {age === "12-18y" && plotting && (
            <DataPlots close={() => setPlotting(false)} />
          )}
          {!flat && (
            <section
              className={`room-section ${expanded ? "expanded" : ""}`}
              aria-label="Interactive Montessori classroom"
            >
              <div className="room-topline">
                <span className="room-label">
                  <span /> {scene.name.toUpperCase()}
                </span>
              </div>
              {room.scenes.length > 1 && (
                <div className="room-scene-navigation">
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
                <Compass size={18} />{" "}
                {roomMaterials.length ? "Materials" : "Room guide"}
                <ArrowDown size={15} />
              </button>
            </section>
          )}
          {room.guide && (
            <section
              className="environment-guide"
              id="environment-guide"
              key={room.id}
            >
              <h2>Room guide</h2>
              <details>
                <summary>About this environment</summary>
                <p className="environment-introduction">
                  {room.guide.introduction}
                </p>
              </details>
              <div className="environment-points">
                {room.guide.points.map((point, index) => (
                  <details id={`environment-${point.id}`} key={point.id}>
                    <summary>
                      <span>{index + 1}</span>
                      {point.title}
                    </summary>
                    <p>{point.description}</p>
                    {point.id === "computers" && (
                      <button
                        className="primary-button"
                        onClick={() => setPlotting(true)}
                      >
                        Compare plots <ArrowUpRight size={16} />
                      </button>
                    )}
                  </details>
                ))}
              </div>
              <details>
                <summary>Sources and review</summary>
                <p>Educational draft awaiting educator review.</p>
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
              </details>
            </section>
          )}
          {roomMaterials.length > 0 && (
            <section className="materials-section" id="materials">
              <div className="section-heading">
                <h2>Materials</h2>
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
                  {collectionMaterials.length} materials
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
                      <span className="card-age">{content[m.id].ageLabel}</span>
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

        <button
          className="text-button"
          onClick={() => navigate({ kind: "parents", age, scene: scene.id })}
        >
          Parent guide
        </button>
        {!ActiveActivity && <ProjectLink />}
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
