import { useEffect, useReducer, useState, useRef } from "react";
import { GuideLink } from "../../components/GuideLink";
import { projects } from "../../content/en/community";
import { keys, titles } from "./model";
import { performanceSession } from "./performance";
import "../soil-study/soil.css";
import "../community/community.css";
import "./piano.css";

export function Piano({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [, render] = useReducer((v) => v + 1, 0);
  const [check, setCheck] = useState(false);
  const [session] = useState(() =>
    performanceSession(() => {
      setCheck(false);
      render();
    }),
  );
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    session.bind();
    return () => {
      session.dispose();
      el.close();
    };
  }, [session]);
  const view = session.view(check);
  const project = projects.piano;
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      className="soil community piano"
      aria-labelledby="piano-title"
    >
      <div className="soil-heading">
        <div>
          <small>{project.area}</small>
          <h2 id="piano-title">{project.title}</h2>
        </div>
        <button aria-label="Close project" onClick={close}>
          ×
        </button>
      </div>
      <p>{project.brief}</p>
      <label className="piano-picker">
        Tune
        <select
          value={view.selected}
          onChange={(e) => session.choose(Number(e.target.value))}
          disabled={view.demo}
        >
          {titles.map((title, i) => (
            <option key={title} value={i}>
              {title}
            </option>
          ))}
        </select>
      </label>
      <div className="piano-case">
        <div className="piano-score" aria-label={view.tune.title + " opening"}>
          {view.phraseVisible ? (
            view.phrase.map((note, i) => (
              <span
                key={i}
                aria-current={i === view.active ? "step" : undefined}
                data-past={i < view.active}
              >
                {note}
              </span>
            ))
          ) : (
            <span>{view.hint ?? view.down ?? "G4  ·  G5"}</span>
          )}
        </div>
        <div role="group" aria-label="Piano keyboard" className="piano-keys">
          {keys.map((key) => (
            <button
              key={key.note}
              aria-label={key.label}
              aria-description={
                view.hint === key.note ? "Next key" : "Shortcut " + key.shortcut
              }
              aria-keyshortcuts={key.shortcut}
              className={key.sharp ? "sharp" : "natural"}
              style={{ left: key.center * 12.5 + "%" }}
              data-next={view.hint === key.note}
              data-down={view.down === key.note}
              disabled={view.demo}
              onPointerDown={(event) => {
                if (event.button === 0) session.play(key.note);
              }}
              onClick={(event) => {
                if (!event.detail) session.play(key.note);
              }}
            >
              <strong>{key.note}</strong>
              <kbd>{key.shortcut}</kbd>
            </button>
          ))}
        </div>
      </div>
      <p role="status">{view.status}</p>
      <div className="project-row">
        {view.buttons.map(({ label, run }, index) => (
          <button
            key={label}
            onClick={run}
            className={index === 0 ? "soil-next" : undefined}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="project-row">
        <button onClick={session.demo}>
          {view.demo ? "Return to my work" : "Show me"}
        </button>
        {!view.demo && (
          <>
            <GuideLink id="piano" tune={view.selected} />
            <button
              disabled={view.complete || view.playing}
              aria-pressed={check}
              onClick={() => setCheck(!check)}
            >
              Check my work
            </button>
            <button onClick={session.reset}>Start again</button>
          </>
        )}
      </div>
      <details>
        <summary>Project notes</summary>
        <p>{project.note}</p>
      </details>
    </dialog>
  );
}
