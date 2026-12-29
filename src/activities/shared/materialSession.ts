import type { MaterialId } from "../../domain/material";
import type { ActivityDefinition } from "../../domain/activity";
import { restoreActivitySession, saveActivitySession } from "./activitySession";

// Both interfaces read the same arrangement. Change the version only when
// the saved shape changes, independently of any changes to its renderer.
const versions: Partial<Record<MaterialId, number>> = {
  "number-rods": 2,
  "world-puzzle-map": 2,
  "table-setting": 2,
  "land-water-forms": 2,
};

export function materialVersion(id: MaterialId) {
  return { id, version: versions[id] ?? 1 };
}

type Model<S> = Pick<
  ActivityDefinition<S, never>,
  "initialState" | "isComplete" | "restoreState"
>;

export function materialSession<S>(id: MaterialId, model: Model<S>) {
  const definition = {
    ...materialVersion(id),
    initialState: model.initialState,
    isComplete: model.isComplete,
    restoreState: model.restoreState,
  };
  let pending: { state: S } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function flush() {
    if (!pending) return;
    clearTimeout(timer);
    saveActivitySession(definition, pending.state);
    pending = undefined;
    globalThis.removeEventListener?.("pagehide", flush);
  }
  return {
    read: () => pending?.state ?? restoreActivitySession(definition).state,
    write(state: S) {
      // Only the latest position is useful while a pencil moves or water flows.
      if (!pending) {
        timer = setTimeout(flush, 240);
        globalThis.addEventListener?.("pagehide", flush);
      }
      pending = { state };
    },
    flush,
  };
}
