import { useSyncExternalStore } from "react";
import "./captions.css";

const key = "montessori:captions";
let sessionChoice: boolean | undefined;
const listeners = new Set<() => void>();
function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

function savedCaptions() {
  if (sessionChoice !== undefined) return sessionChoice;
  try {
    return localStorage.getItem(key) !== "off";
  } catch {
    return true;
  }
}

/** Reading silently always shows the script without changing the saved choice. */
export function useCaptions(id: string, silent: boolean) {
  const enabled = useSyncExternalStore(subscribe, savedCaptions);
  const visible = silent || enabled;
  function toggle() {
    sessionChoice = !enabled;
    listeners.forEach((notify) => notify());
    try {
      localStorage.setItem(key, enabled ? "off" : "on");
    } catch {
      // Share the setting within this tab even on devices that block storage.
    }
  }
  return {
    visible,
    button: (
      <button
        type="button"
        className="caption-toggle"
        aria-label="Captions"
        aria-pressed={visible}
        aria-controls={id}
        title={
          silent
            ? "Captions stay on without narration"
            : visible
              ? "Hide captions"
              : "Show captions"
        }
        disabled={silent}
        onClick={toggle}
      >
        CC
      </button>
    ),
  };
}
