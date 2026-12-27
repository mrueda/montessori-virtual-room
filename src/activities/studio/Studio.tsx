import { useEffect, useRef, useState } from "react";
import { GuideLink } from "../../components/GuideLink";
import { projects } from "../../content/en/community";
import type { StudioId } from "./model";
import { studioActivity, type StudioActivity } from "./activity";
import "./studio.css";

export function Studio({ id, close }: { id: StudioId; close: () => void }) {
  return <StudioDialog activity={studioActivity(id)} close={close} />;
}

export function StudioDialog<S, A extends string>({
  activity,
  close,
}: {
  activity: StudioActivity<S, A>;
  close: () => void;
}) {
  const {
    id,
    initialState,
    reduce,
    example: actions,
    targets,
    message,
    isComplete,
    paint,
  } = activity;
  const project = projects[id];
  const dialog = useRef<HTMLDialogElement>(null);
  const page = useRef<HTMLCanvasElement>(null);
  const [work, setWork] = useState(initialState);
  const [step, show] = useState(-1);
  const [check, setCheck] = useState(false);
  const demo = step >= 0;
  const state = demo
    ? actions.slice(0, step).reduce(reduce, initialState())
    : work;
  const cue = demo ? actions[step] : undefined;
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!demo) return;
    const end = step === actions.length;
    const timer = setTimeout(
      () => show(end ? -1 : step + 1),
      end ? 2700 : 1550,
    );
    return () => clearTimeout(timer);
  }, [step, demo, actions]);
  useEffect(() => {
    const c = page.current!.getContext("2d")!;
    c.setTransform(2, 0, 0, 2, 0, 0);
    paint(c, state);
  }, [paint, state]);
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      className="soil community studio"
      aria-labelledby="studio-name"
    >
      <div className="soil-heading">
        <div>
          <small>{project.area}</small>
          <h2 id="studio-name">{project.title}</h2>
        </div>
        <button aria-label="Close project" onClick={close}>
          ×
        </button>
      </div>
      <p>{project.brief}</p>
      <div className="studio-page" role="group" aria-label={project.title}>
        <canvas ref={page} width={2000} height={1120} aria-hidden="true" />
        {targets(state).map(
          ({ action, label, description, pressed, disabled, x, y, w, h }) => (
            <button
              key={action}
              aria-label={label}
              aria-description={description}
              aria-pressed={pressed}
              disabled={demo || disabled}
              data-cue={cue === action}
              style={{
                left: x / 10 + "%",
                top: y / 5.6 + "%",
                width: w / 10 + "%",
                height: h / 5.6 + "%",
              }}
              onClick={() => {
                setCheck(false);
                setWork(reduce(work, action));
              }}
            />
          ),
        )}
      </div>
      <p role="status">{message(state, check && !demo)}</p>
      <div className="project-row">
        <button className="soil-next" onClick={() => show(demo ? -1 : 0)}>
          {demo ? "Return to my work" : "Show me"}
        </button>
        {!demo && (
          <>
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
                setWork(initialState());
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
        <p>{project.note}</p>
        <p>
          Illustrative adolescent project. Educational draft awaiting review.
        </p>
      </details>
    </dialog>
  );
}
