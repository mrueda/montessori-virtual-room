import { useState, useRef, useEffect, useReducer } from "react";
import { GuideLink } from "../../components/GuideLink";
import { projects } from "../../content/en/community";
import { drawCell } from "./drawing";
import {
  type Action,
  parts,
  layers,
  controls,
  targets,
  initialState,
  reduce,
  isComplete,
  checkWork,
  message,
  demoSteps,
  sources,
} from "./model";
import "./cell.css";

export function CellModel({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const [work, dispatch] = useReducer(reduce, undefined, initialState);
  const [step, show] = useState(-1);
  const [checking, check] = useState(false);
  const demo = step >= 0;
  const s = demo
    ? demoSteps.slice(0, step).reduce(reduce, initialState())
    : work;
  const section = layers[s.layer];
  const project = projects["cell-model"];
  const next = demo ? demoSteps[step] : undefined;
  const cue = section.parts.find((id) => id === next);
  function act(a: Action) {
    check(false);
    dispatch(a);
  }
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (step < 0) return;
    const end = step === demoSteps.length;
    const timer = setTimeout(
      () => show(end ? -1 : step + 1),
      end ? 3400 : 2550,
    );
    return () => clearTimeout(timer);
  }, [step]);
  useEffect(() => {
    drawCell(surface.current!.getContext("2d")!, s, cue);
  }, [s, cue]);
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      className="soil community cell-model"
      aria-labelledby="cell-title"
    >
      <div className="soil-heading">
        <div>
          <small>{project.area}</small>
          <h2 id="cell-title">{project.title}</h2>
        </div>
        <button aria-label="Close project" onClick={close}>
          ×
        </button>
      </div>
      <fieldset disabled={demo}>
        <div className="cell-layout">
          <div
            className="cell-cutaway"
            role="group"
            aria-label="Plant cell model"
          >
            <canvas
              ref={surface}
              width={1240}
              height={960}
              aria-hidden="true"
            />
            {section.parts.map((id) =>
              targets(s, id).map(({ x, z, w, d, label }) => (
                <button
                  key={label}
                  aria-label={label}
                  aria-description={parts[id].detail}
                  style={{
                    left: (310 + x) / 6.2 + "%",
                    top: (240 + z) / 4.8 + "%",
                    width: w / 6.2 + "%",
                    height: d / 4.8 + "%",
                  }}
                  onClick={() => act(id)}
                />
              )),
            )}
          </div>
          <div className="cell-key">
            <h3>{section.title}</h3>
            {section.parts.map((id) => (
              <button
                key={id}
                aria-pressed={s.selected === id}
                aria-description={parts[id].detail}
                aria-label={parts[id].name}
                onClick={() => act(id)}
              >
                <i style={{ background: parts[id].color }} />
                {parts[id].name}
                {s.seen.includes(id) && <span aria-hidden="true">✓</span>}
              </button>
            ))}
          </div>
        </div>
        <p role="status">{checking && !demo ? checkWork(s) : message(s)}</p>
        <div className="project-row">
          {controls(s).map(([a, label]) => (
            <button
              key={label}
              className={a === "zoom" ? "soil-next" : undefined}
              data-cue={a === next}
              onClick={() => act(a)}
            >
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
            <GuideLink id="cell-model" />
            <button
              disabled={isComplete(s)}
              aria-pressed={checking}
              onClick={() => check(!checking)}
            >
              Check my work
            </button>
            <button onClick={() => act("reset")}>Start again</button>
          </>
        )}
      </div>
      <details>
        <summary>Project notes</summary>
        <p>{project.note}</p>
        <p>
          Illustrative model with enlarged structures and added colors.
          Educational draft awaiting review.
        </p>
        {sources.map(([name, url]) => (
          <a href={url} key={url} target="_blank" rel="noopener noreferrer">
            {name}
          </a>
        ))}
      </details>
    </dialog>
  );
}
