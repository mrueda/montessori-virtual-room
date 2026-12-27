import WorkedExample from "./shared/WorkedExample";
import {
  Component,
  Suspense,
  lazy,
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
const GuidedDemonstration = lazy(
  () => import("./demonstration/GuidedDemonstration"),
);

class ActivityViewBoundary extends Component<
  {
    children: ReactNode;
    on2D: () => void;
    onExit: () => void;
    onReset: () => void;
    threeD: boolean;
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
          Your arrangement is still here. Choose another view or return to the
          classroom.
        </p>
        <div className="work-controls">
          {this.props.threeD && (
            <button className="secondary-button" onClick={this.props.on2D}>
              Continue in 2D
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
  const [session] = useState(() => restoreActivitySession(definition));
  const [state, dispatch] = useReducer(
    (s: S, a: { type: "reset" } | { type: "action"; action: A }) =>
      a.type === "reset"
        ? definition.initialState()
        : definition.reduce(s, a.action),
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
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStorageAvailable(saveActivitySession(definition, state));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [definition, state]);
  useEffect(() => {
    const flush = () => saveActivitySession(definition, currentState.current);
    window.addEventListener("pagehide", flush);
    return () => {
      flush();
      window.removeEventListener("pagehide", flush);
    };
  }, [definition]);
  const [checked, setChecked] = useState<{ state: S; message: string } | null>(
    null,
  );
  const [dimension, setDimension] = useState<"2d" | "3d">("2d");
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
  const sendAction = useCallback(
    (action: A) => dispatch({ type: "action", action }),
    [],
  );
  const View =
    dimension === "3d" && definition.View3D
      ? definition.View3D
      : definition.View;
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
          {(definition.example || definition.demonstration) && (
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
          {definition.View3D && (
            <div
              className="dimension-switch"
              role="group"
              aria-label="Activity view"
            >
              <button
                aria-pressed={dimension === "2d"}
                onClick={() => setDimension("2d")}
              >
                2D
              </button>
              <button
                aria-pressed={dimension === "3d"}
                onClick={() => setDimension("3d")}
              >
                3D
              </button>
            </div>
          )}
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
      {guidance && (definition.demonstration || definition.example) && (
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
          key={`${dimension}:${demonstrating}:${viewAttempt}`}
          threeD={dimension === "3d" || demonstrating}
          on2D={() => {
            setDimension("2d");
            setDemonstrating(false);
          }}
          onReset={resetWork}
          onExit={onExit}
        >
          <Suspense
            fallback={<p className="loading">Preparing your 3D work mat…</p>}
          >
            {demonstrating && definition.example ? (
              <WorkedExample
                definition={definition}
                View={View}
                onClose={closeExample}
              />
            ) : demonstrating && definition.demonstration ? (
              <GuidedDemonstration
                load={definition.demonstration}
                title={content[materialId].name}
                onClose={closeExample}
              />
            ) : (
              <View state={state} dispatch={sendAction} guidance={guidance} />
            )}
          </Suspense>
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
