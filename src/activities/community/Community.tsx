import { Seedlings } from "./Seedlings";
import { useEffect, useReducer, useRef, useState } from "react";
import {
  projects,
  projectIds,
  type ProjectId,
} from "../../content/en/community";
import {
  apples,
  coins,
  tools,
  tanks,
  beds,
  reading,
  initialState,
  reduce,
  isComplete,
  message,
  money,
  examples,
} from "./model";
import "./community.css";

export function Community({ lab = false }: { lab?: boolean }) {
  const [id, open] = useState<ProjectId>();
  return (
    <>
      <div className={lab ? "project-row" : "lab-entry"}>
        {!lab && (
          <div>
            <p className="eyebrow">COMMUNITY PROJECTS</p>
            <h2>Garden and farm shop</h2>
          </div>
        )}
        {projectIds
          .filter((k) => (k === "light" || k === "gravity") === lab)
          .map((key) => (
            <button
              key={key}
              className="primary-button"
              onClick={() => open(key)}
            >
              {projects[key].title}
            </button>
          ))}
      </div>
      {id && <Project id={id} close={() => open(undefined)} />}
    </>
  );
}
function Project({ id, close }: { id: ProjectId; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [work, act] = useReducer(reduce, id, initialState);
  const [step, show] = useState(-1);
  const [check, setCheck] = useState(false);
  const demo = step >= 0;
  const s = demo
    ? examples[id].slice(0, step).reduce(reduce, initialState(id))
    : work;
  const r = reading(s);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    if (step < 0) return;
    const done = step === examples[id].length;
    const timer = setTimeout(
      () => show(done ? -1 : step + 1),
      done ? 2400 : 1200,
    );
    return () => clearTimeout(timer);
  }, [step, id]);
  return (
    <dialog
      className="soil community"
      ref={ref}
      onCancel={close}
      aria-labelledby="project-title"
    >
      <div className="soil-heading">
        <div>
          <small>{projects[id].area}</small>
          <h2 id="project-title">{projects[id].title}</h2>
        </div>
        <button aria-label="Close project" onClick={close}>
          ×
        </button>
      </div>
      <p>{projects[id].brief}</p>
      <fieldset disabled={demo}>
        {id === "light" || id === "gravity" ? (
          <Seedlings trial={{ ...s, id }} />
        ) : id === "rainwater" ? (
          <>
            <div className="project-row">
              {tanks.map((v, i) => (
                <div
                  className="tank"
                  key={v}
                  style={{
                    backgroundSize: "100% " + (100 * r.levels[i]) / v + "%",
                  }}
                >
                  {i === 1 && !s.connected
                    ? "Offline"
                    : r.levels[i] + " / " + v + " L"}
                </div>
              ))}
            </div>
            <div className="project-row">
              {beds.map((v, i) => (
                <button
                  className="bed"
                  key={v}
                  disabled={!r.left || !!r.lost}
                  style={{
                    flex: v,
                    backgroundSize:
                      Math.min(100, (100 * s.delivered[i]) / v) + "% 100%",
                  }}
                  onClick={() => act(`bed-${i}`)}
                >
                  Water bed {i ? "B" : "A"} · {v / 10} m²
                </button>
              ))}
            </div>
          </>
        ) : s.sale ? (
          <>
            <h3>Cash drawer</h3>
            <div className="project-row">
              {coins.map((c) => (
                <button
                  className="coin"
                  key={c}
                  disabled={r.balance <= 0}
                  onClick={() => act(`coin-${c}`)}
                >
                  {money(c)}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="project-row">
              <strong>€4.50/kg</strong>
              <output>{r.net} g</output>
            </div>
            {["Crate", "On the scale"].map((title, j) => (
              <div key={title}>
                <h3>{title}</h3>
                <div className="project-row fruit">
                  {apples.map(
                    (weight, i) =>
                      s.picked.includes(i) === !!j && (
                        <button
                          key={i}
                          aria-label={
                            (j ? "Remove" : "Weigh") + " apple " + (i + 1)
                          }
                          aria-description={weight + " g"}
                          onClick={() => act(`apple-${i}`)}
                        >
                          {weight} g
                        </button>
                      ),
                  )}
                </div>
              </div>
            ))}
          </>
        )}
        <p role="status">{message(s, check && !demo)}</p>
        <div className="project-row">
          {tools(s).map(([a, label]) => (
            <button className="soil-next" key={a} onClick={() => act(a)}>
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="project-row">
        <button onClick={() => show(demo ? -1 : 0)}>
          {demo ? "Return to my work" : "Show me"}
        </button>
        {!demo && (
          <>
            <button
              disabled={isComplete(s)}
              onClick={() => setCheck(!check)}
              aria-pressed={check}
            >
              Check my work
            </button>
            <button
              onClick={() => {
                act("reset");
                setCheck(false);
              }}
            >
              Start again
            </button>
          </>
        )}
      </div>
      <details>
        <summary>Project notes</summary>
        <p>{projects[id].note}</p>Illustrative adolescent project. Educational
        draft awaiting review.
      </details>
    </dialog>
  );
}
