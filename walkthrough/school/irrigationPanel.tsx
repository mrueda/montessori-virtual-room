import { ArrowLeft, CloudRain, Droplets, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  beds,
  isComplete,
  message,
  reading,
  tools,
} from "../../src/activities/community/model";
import { projects } from "../../src/content/en/community";
import { irrigate, irrigationSession } from "./irrigationState";
import "./irrigation.css";

export function IrrigationPanel({
  onBack,
  onClose,
}: {
  onBack: () => void;
  onClose: () => void;
}) {
  const state = useSyncExternalStore(
    irrigationSession.subscribe,
    irrigationSession.read,
  );
  const { left, lost } = reading(state);
  const complete = isComplete(state);
  const water = !!left && !lost;
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, []);
  return (
    <section
      tabIndex={-1}
      ref={panel}
      className="irrigation-panel glass"
      aria-label="Rain harvest in the schoolyard"
    >
      <div className="irrigation-heading">
        <button
          onClick={onBack}
          aria-label="Return to rain harvest in the adolescent classroom"
        >
          <ArrowLeft />
          Classroom
        </button>
        <strong>{projects.rainwater.title}</strong>
        <button
          onClick={() => irrigate("reset")}
          aria-label="Start again"
          title="Start again"
        >
          <RotateCcw />
        </button>
        <button
          onClick={onClose}
          aria-label="Return to schoolyard"
          title="Return to schoolyard"
        >
          <X />
        </button>
      </div>
      <div className="irrigation-message" role="status">
        {message(state)}
      </div>
      {!complete && (
        <div className="irrigation-actions">
          {water &&
            beds.map((litres, index) => {
              const name = index ? "B" : "A";
              return (
                <button
                  key={name}
                  className="primary"
                  onClick={() => irrigate(`bed-${index}`)}
                  aria-label={"Water bed " + name + " · " + litres / 10 + " m²"}
                >
                  <Droplets /> {name} · {litres / 10} m²
                </button>
              );
            })}
          {tools(state).map(([action, label]) => (
            <button
              key={action}
              className={action === "rain" ? "primary" : "secondary"}
              onClick={() => irrigate(action)}
            >
              {action === "rain" && <CloudRain />}
              {label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
