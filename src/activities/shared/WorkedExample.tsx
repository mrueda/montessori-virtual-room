import type { ComponentType } from "react";
import type { ActivityViewProps } from "../../domain/activity";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ActivityDefinition } from "../../domain/activity";
import useStepNarration from "./useStepNarration";
export default function WorkedExample<S, A>({
  definition,
  onClose,
  View: ExampleView,
}: {
  definition: ActivityDefinition<S, A>;
  onClose: () => void;
  View?: ComponentType<ActivityViewProps<S, A>>;
}) {
  const steps = useMemo(() => definition.example!(), [definition]);
  const [index, setIndex] = useState(0),
    [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const heading = useRef<HTMLHeadingElement>(null);
  const narration = useStepNarration(steps[index].caption);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    const pause = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const duration =
      steps[index].duration ??
      Math.max(2400, steps[index].caption.split(/\s+/).length * 400);
    const timer = window.setTimeout(
      () => setIndex((i) => Math.min(i + 1, steps.length - 1)),
      duration / speed,
    );
    return () => window.clearTimeout(timer);
  }, [playing, steps, index, speed]);
  useEffect(() => {
    if (index === steps.length - 1) setPlaying(false);
  }, [index, steps.length]);
  const View = ExampleView ?? definition.View;
  return (
    <section className="worked-example" aria-label="Moving example">
      <h2 ref={heading} tabIndex={-1}>
        Watch the movement
      </h2>
      <p className="work-caption">
        A separate example. Your arrangement is waiting exactly as you left it.
      </p>
      <div className="work-controls">
        <button
          className="secondary-button"
          onClick={() => {
            if (index === steps.length - 1) setIndex(0);
            setPlaying(!playing);
          }}
        >
          {playing ? "Pause example" : "Play example"}
        </button>
        <button
          className="secondary-button"
          disabled={index === 0}
          onClick={() => {
            setPlaying(false);
            setIndex((i) => i - 1);
          }}
        >
          Previous step
        </button>
        <button
          className="secondary-button"
          disabled={index === steps.length - 1}
          onClick={() => {
            setPlaying(false);
            setIndex((i) => i + 1);
          }}
        >
          Next step
        </button>
        <button className="secondary-button" onClick={onClose}>
          Return to my work
        </button>
        <label>
          Example pace{" "}
          <select
            value={speed}
            onChange={(event) => setSpeed(Number(event.target.value))}
          >
            <option value={1}>Gentle</option>
            <option value={0.5}>Slow</option>
          </select>
        </label>
        {narration.available && (
          <button
            className="secondary-button"
            aria-pressed={narration.enabled}
            onClick={() => {
              setPlaying(false);
              narration.toggle();
            }}
          >
            {narration.enabled ? "Stop reading steps" : "Read steps aloud"}
          </button>
        )}
      </div>
      <p className="work-caption">
        Step {index + 1} of {steps.length}
      </p>
      <p className="example-caption" role="status">
        {steps[index].caption}
      </p>
      <div inert className="example-surface">
        <View state={steps[index].state} dispatch={() => {}} guidance={false} />
      </div>
    </section>
  );
}
