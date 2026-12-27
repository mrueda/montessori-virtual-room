import { ChevronRight, DoorOpen, Footprints, Trees } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { staff } from "../../src/content/en/assistant";
import { rooms } from "../../src/content/materials";
import {
  doors,
  exitDoors,
  pairs,
  type Destination,
  type Portal,
} from "./layout";

type Visit = (id: Portal) => void;

export function DoorMarkers({
  campus,
  approach,
  visit,
  startTour,
}: {
  campus: boolean;
  approach: boolean;
  visit: Visit;
  startTour: () => void;
}) {
  if (!campus)
    return exitDoors.map(({ id }) => (
      <button
        key={id}
        hidden
        className="marker featured doorway"
        data-anchor={id}
        aria-label="Exit to hallway"
        onClick={() => visit(id)}
      >
        <span className="dot" />
        <span className="label">
          <DoorOpen /> Hallway
        </span>
      </button>
    ));
  if (approach)
    return (
      <>
        <div
          hidden
          className="front-actions featured glass"
          data-anchor="front-door"
          role="group"
          aria-label="School entrance"
        >
          <button className="marker primary" onClick={startTour}>
            <Footprints /> Virtual tour
          </button>
          <button className="marker" onClick={() => visit("front-door")}>
            <DoorOpen /> Enter school
          </button>
        </div>
        <button
          hidden
          className="marker doorway"
          data-anchor="guide"
          aria-label="Meet the assistant"
          onClick={() => visit("guide")}
        >
          <span className="dot" />
          <span className="label">Meet Olivia</span>
        </button>
      </>
    );
  return (
    <>
      <button
        hidden
        className="marker featured doorway"
        data-anchor="front-exit"
        aria-label="Go to the front entrance"
        onClick={() => visit("front-exit")}
      >
        <span className="dot" />
        <span className="label">
          <DoorOpen /> Front entrance
        </span>
      </button>
      <button
        hidden
        className="marker doorway staff-marker"
        data-anchor="clara"
        aria-label={
          "Meet " + staff.clara.title + ", " + staff.clara.role.toLowerCase()
        }
        onClick={() => visit("clara")}
      >
        <span className="dot" />
        <span className="label">{staff.clara.title}</span>
      </button>
      {doors.map(({ age, name, ages }) => (
        <button
          key={age}
          hidden
          className="marker doorway"
          data-anchor={age}
          aria-label={"Enter " + name + " · " + ages}
          onClick={() => visit(age)}
        >
          <span className="dot" />
          <span className="label">
            <span>
              {name}
              <small>
                {age === "12-18y" ? "↑ Upstairs · " : ""}
                {ages}
              </small>
            </span>
            <ChevronRight />
          </span>
        </button>
      ))}
      {(["yard", "hallway"] as const).map((to) => (
        <button
          key={to}
          hidden
          className="marker featured doorway"
          data-anchor={to}
          aria-label={
            to === "yard" ? "Go to the schoolyard" : "Go inside the school"
          }
          onClick={() => visit(to)}
        >
          <span className="dot" />
          <span className="label">
            {to === "yard" ? (
              <>
                <Trees /> Schoolyard
              </>
            ) : (
              <>
                <DoorOpen /> Hallway
              </>
            )}
          </span>
        </button>
      ))}
    </>
  );
}

export function SchoolMap({
  current,
  visit,
}: {
  current: Destination;
  visit: Visit;
}) {
  return (
    <nav className="school-map" aria-label="School map">
      <button
        className="map-yard"
        aria-current={current.place === "yard" ? "location" : undefined}
        onClick={() => visit("yard")}
      >
        <Trees /> Schoolyard
      </button>
      <button
        className="map-hall"
        aria-current={current.place === "hallway" ? "location" : undefined}
        onClick={() => visit("hallway")}
      >
        Hallway
      </button>
      {[...pairs].reverse().flatMap((pair) =>
        pair.map((id) => (
          <button
            key={id}
            onClick={() => visit(id)}
            aria-current={
              current.place === "room" && current.age === id
                ? "location"
                : undefined
            }
          >
            <span>{rooms[id].name.replace(/^The /, "")}</span>
            <span>
              {id === "12-18y" ? "↑ Upstairs · " : ""}
              {rooms[id].ageLabel}
            </span>
          </button>
        )),
      )}
      <button
        className="map-yard"
        aria-current={current.place === "entrance" ? "location" : undefined}
        onClick={() => visit("entrance")}
      >
        <DoorOpen /> Front entrance
      </button>
    </nav>
  );
}

// A quick tap takes one step. Holding a direction lets touch users cross
// the garden without repeatedly tapping, with the same speed as the keys.
export function WalkButton({
  direction,
  hold,
  step,
  children,
}: {
  direction: 1 | -1;
  hold: (dir: 1 | -1 | 0) => void;
  step: () => void;
  children: ReactNode;
}) {
  const timeout = useRef<number | null>(null);
  const holding = useRef(false);
  function release() {
    if (timeout.current !== null) clearTimeout(timeout.current);
    timeout.current = null;
    if (holding.current) hold(0);
  }
  useEffect(
    () => () => {
      if (timeout.current !== null) clearTimeout(timeout.current);
    },
    [],
  );
  const name = direction === 1 ? "Walk forward" : "Walk backward";
  return (
    <button
      className="glass"
      aria-label={name}
      title={name + (direction === 1 ? " (↑)" : " (↓)")}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        holding.current = false;
        timeout.current = window.setTimeout(() => {
          holding.current = true;
          hold(direction);
        }, 210);
      }}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onPointerUp={release}
      onClick={(e) => {
        if (!holding.current || !e.detail) step();
        holding.current = false;
      }}
    >
      {children}
    </button>
  );
}
