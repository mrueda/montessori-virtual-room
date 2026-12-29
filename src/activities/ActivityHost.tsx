import WorkedExample from "./shared/WorkedExample";
import {
  Component,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  RotateCcw,
  Lightbulb,
  Play,
  ClipboardCheck,
  BookOpen,
} from "lucide-react";
import MaterialPanel from "../components/MaterialPanel";
import { GuideLink } from "../components/GuideLink";
import {
  restoreActivitySession,
  saveActivitySession,
} from "./shared/activitySession";
import { content } from "../content/en/materials";
import { activityContent } from "../content/en/activities";
import { materials } from "../content/materials";
import type { AgeGroupId, MaterialId } from "../domain/material";
import type { ActivityDefinition, ProgressEvent } from "../domain/activity";
class ActivityViewBoundary extends Component<
  {
    children: ReactNode;
    onCloseExample: () => void;
    onExit: () => void;
    onReset: () => void;
    demonstrating: boolean;
  },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="room-fallback" role="alert">
        <h2>This view could not load.</h2>
        <p>
          Your arrangement is still here. Try again or return to the classroom.
        </p>
        <div className="work-controls">
          {this.props.demonstrating && (
            <button
              className="secondary-button"
              onClick={this.props.onCloseExample}
            >
              Return to my work
            </button>
          )}
          <button className="secondary-button" onClick={this.props.onReset}>
            Start fresh
          </button>
          <button className="secondary-button" onClick={this.props.onExit}>
            Return to the classroom
          </button>
        </div>
      </section>
    );
  }
}
export default function ActivityHost<S, A>({
  definition,
  materialId,
  age,
  onExit,
  onProgress,
}: {
  definition: ActivityDefinition<S, A>;
  materialId: MaterialId;
  age: AgeGroupId;
  onExit: () => void;
  onProgress: (event: ProgressEvent) => void;
}) {
  const [session, setSession] = useState(() =>
    restoreActivitySession(definition),
  );
  const [state, dispatch] = useReducer(
    (
      s: S,
      a:
        | { type: "reset" }
        | { type: "restore"; state: S }
        | { type: "action"; action: A },
    ) => {
      if (a.type === "reset") return definition.initialState();
      if (a.type === "restore") return a.state;
      return definition.reduce(s, a.action);
    },
    session.state,
  );
  const currentState = useRef(state);
  currentState.current = state;
  const heading = useRef<HTMLHeadingElement>(null);
  const showMe = useRef<HTMLButtonElement>(null);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [adult, setAdult] = useState(false);
  const [viewAttempt, setViewAttempt] = useState(0);
  const material = materials.find((m) => m.id === materialId);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() =>
      heading.current?.focus({ preventScroll: true }),
    );
    return () => window.cancelAnimationFrame(frame);
  }, []);
  // Only persist changes made here. A second tab with an untouched example
  // must not replace a more recent arrangement when it closes.
  const stored = useRef(state);
  const flush = useCallback(() => {
    const current = currentState.current;
    if (stored.current === current) return;
    stored.current = current;
    return saveActivitySession(definition, current);
  }, [definition]);
  useEffect(() => {
    if (stored.current === state) return;
    const timer = window.setTimeout(() => {
      const saved = flush();
      if (saved !== undefined) setStorageAvailable(saved);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [flush, state]);
  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      flush();
      window.removeEventListener("pagehide", flush);
    };
  }, [flush]);
  const [checked, setChecked] = useState<{ state: S; message: string } | null>(
    null,
  );
  const [demonstrating, setDemonstrating] = useState(false);
  const [guidance, setGuidance] = useState(false);
  const complete = definition.isComplete(state),
    wasComplete = useRef(false),
    started = useRef(false);
  useEffect(() => {
    if (!started.current) {
      onProgress({
        type: "started",
        activityId: definition.id,
        version: definition.version,
        timestamp: new Date().toISOString(),
      });
      started.current = true;
    }
  }, [definition, onProgress]);
  useEffect(() => {
    if (complete && !wasComplete.current)
      onProgress({
        type: "completed",
        activityId: definition.id,
        version: definition.version,
        timestamp: new Date().toISOString(),
      });
    wasComplete.current = complete;
  }, [complete, definition, onProgress]);
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      const latest = restoreActivitySession(definition);
      if (!latest.restored) return;
      stored.current = latest.state;
      setSession(latest);
      setChecked(null);
      setDemonstrating(false);
      dispatch({ type: "restore", state: latest.state });
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, [definition]);
  const sendAction = useCallback(
    (action: A) => dispatch({ type: "action", action }),
    [],
  );
  const { View } = definition;
  const closeExample = () => {
    setDemonstrating(false);
    window.requestAnimationFrame(() => showMe.current?.focus());
  };
  const resetWork = () => {
    dispatch({ type: "reset" });
    setDemonstrating(false);
    setChecked(null);
    setViewAttempt((attempt) => attempt + 1);
    onProgress({
      type: "reset",
      activityId: definition.id,
      version: definition.version,
      timestamp: new Date().toISOString(),
    });
  };
  return (
    <main className="activity-page">
      <button className="text-button" onClick={onExit}>
        <ArrowLeft size={16} /> Back to the classroom
      </button>
      <div className="activity-heading">
        <div>
          <p className="eyebrow">
            {materials.find((m) => m.id === materialId)?.area} · A MOMENT TO
            CONCENTRATE
          </p>
          <h1 ref={heading} tabIndex={-1}>
            {content[materialId].name}
          </h1>
        </div>
        <div className="activity-actions">
          {definition.example && (
            <button
              ref={showMe}
              className="secondary-button show-me-button"
              aria-pressed={demonstrating}
              onClick={() => setDemonstrating(true)}
            >
              <Play size={17} /> Show me
            </button>
          )}
          <GuideLink id={materialId} age={age} />
          <button
            className="secondary-button"
            aria-controls="activity-feedback"
            disabled={demonstrating}
            onClick={() =>
              setChecked({
                state,
                message:
                  definition.checkWork?.(state) ??
                  activityContent[materialId].guidance,
              })
            }
          >
            <ClipboardCheck size={17} /> Check my work
          </button>
          <button
            className="secondary-button"
            aria-pressed={guidance}
            onClick={() => setGuidance(!guidance)}
          >
            <Lightbulb size={17} /> Guidance
          </button>
          <button className="secondary-button" onClick={resetWork}>
            <RotateCcw size={16} /> Start again
          </button>
        </div>
      </div>
      <div className="activity-context">
        <p className="session-note">
          {storageAvailable
            ? session.restored
              ? "Your saved arrangement is ready. Work is remembered on this device."
              : "Your work is remembered on this device."
            : "Your work stays available while this page is open."}
        </p>
        <button
          className="text-button"
          disabled={demonstrating}
          onClick={() => setAdult(true)}
        >
          <BookOpen size={16} /> Parent & educator notes
        </button>
      </div>
      <div
        id="activity-feedback"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {!demonstrating && (complete || checked) && (
          <div
            className={`activity-feedback ${complete ? "work-complete" : ""}`}
          >
            <h2>
              {complete
                ? (definition.completionHeading ?? "Activity complete")
                : checked?.state === state
                  ? "A closer look at your work"
                  : "Ready for another look?"}
            </h2>
            <p>
              {complete
                ? activityContent[materialId].completion
                : checked?.state === state
                  ? checked.message
                  : "You’ve continued exploring. Check again when you’re ready to review your work."}
            </p>
            {complete && checked?.state === state && (
              <p className="checked-observation">{checked.message}</p>
            )}
            {complete && (
              <span>
                You can explore further, repeat, or return to the classroom.
              </span>
            )}
          </div>
        )}
      </div>
      {guidance && definition.example && (
        <div className="guidance-demo-invitation">
          <div>
            <h3>See the movement, one step at a time.</h3>
            <p>Watch a separate example, then continue your own work.</p>
          </div>
          <button
            className="secondary-button"
            onClick={() => setDemonstrating(true)}
          >
            <Play size={17} /> Watch a demonstration
          </button>
        </div>
      )}
      {!adult && (
        <ActivityViewBoundary
          key={`${demonstrating}:${viewAttempt}`}
          demonstrating={demonstrating}
          onCloseExample={closeExample}
          onReset={resetWork}
          onExit={onExit}
        >
          {demonstrating && definition.example ? (
            <WorkedExample definition={definition} onClose={closeExample} />
          ) : (
            <View state={state} dispatch={sendAction} guidance={guidance} />
          )}
        </ActivityViewBoundary>
      )}
      <p className="completion-note" aria-hidden={complete || undefined}>
        {complete
          ? activityContent[materialId].completion
          : "Take your time. This space is yours."}
      </p>
      {adult && material && (
        <MaterialPanel
          material={material}
          initiallyAdult
          startLabel="Return to my work"
          onClose={() => setAdult(false)}
          onStart={() => setAdult(false)}
        />
      )}
    </main>
  );
}
