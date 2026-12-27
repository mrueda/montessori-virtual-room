import { useEffect, useRef, useState } from "react";
import { GuideLink } from "../../../components/GuideLink";
import { projects, type LabId } from "../../../content/en/community";
import { demoSteps, initialState, reduce, isComplete, message } from "./model";
import { demoSpot, describe, targets } from "./board";
import { paintLab } from "./paint";
import "./biology.css";

export function BiologyLab({
  id,
  close,
  exploreCell,
}: {
  id: LabId;
  close: () => void;
  exploreCell: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const board = useRef<HTMLCanvasElement>(null);
  const [work, setWork] = useState(() => initialState(id));
  const [step, show] = useState(-1);
  const [check, setCheck] = useState(false);
  const project = projects[id];
  const demo = step >= 0;
  const steps = demoSteps[id];
  const state = demo
    ? steps.slice(0, step).reduce(reduce, initialState(id))
    : work;
  const next = demo && step < steps.length ? demoSpot(id, step) : null;
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (step < 0) return;
    const end = step === steps.length;
    const timer = setTimeout(
      () => show(end ? -1 : step + 1),
      end ? 2600 : 1550,
    );
    return () => clearTimeout(timer);
  }, [step, steps]);
  useEffect(() => {
    const c = board.current!.getContext("2d")!;
    c.setTransform(2, 0, 0, 2, 0, 0);
    paintLab(c, state);
  }, [state]);
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      className="soil community biology"
      aria-labelledby="biology-title"
    >
      <div className="soil-heading">
        <div>
          <small>{project.area}</small>
          <h2 id="biology-title">{project.title}</h2>
        </div>
        <button aria-label="Close project" onClick={close}>
          ×
        </button>
      </div>
      <p>{project.brief}</p>
      <div
        className="biology-board"
        role="group"
        aria-label={
          id === "plant-cell" ? "Virtual microscope" : "Blood flow diagram"
        }
      >
        <canvas ref={board} width={2000} height={1120} aria-hidden="true" />
        {targets(state).map(({ action, label, x, y, width, height }) => (
          <button
            key={action}
            aria-label={label}
            aria-description={describe(state, action)}
            disabled={demo}
            data-cue={action === next?.action}
            style={{
              left: x / 10 + "%",
              top: y / 5.6 + "%",
              width: width / 10 + "%",
              height: height / 5.6 + "%",
            }}
            onClick={() => {
              setCheck(false);
              setWork(reduce(work, action));
            }}
          />
        ))}
      </div>
      <p role="status">{message(state, check && !demo)}</p>
      <div className="project-row">
        <button onClick={() => show(demo ? -1 : 0)}>
          {demo ? "Return to my work" : "Show me"}
        </button>
        {!demo && (
          <>
            {id === "plant-cell" && isComplete(state) && (
              <button className="soil-next" onClick={exploreCell}>
                Explore the cell model
              </button>
            )}
            <GuideLink id={id} />
            <button
              disabled={isComplete(state)}
              aria-pressed={check}
              onClick={() => setCheck(!check)}
            >
              Check my work
            </button>
            <button
              onClick={() => {
                setCheck(false);
                setWork(initialState(id));
              }}
            >
              Start again
            </button>
          </>
        )}
      </div>
      <details>
        <summary>Project notes</summary>
        <p>{project.note}</p>
        <p>
          Illustrative adolescent project. Educational draft awaiting review.
        </p>
      </details>
    </dialog>
  );
}
