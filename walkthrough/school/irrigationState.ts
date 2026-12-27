import {
  initialState,
  reduce,
  type Action,
  type State,
} from "../../src/activities/community/model";

// The tabletop model and the real-size garden are two views of one project.
// Switching rooms remounts their geometry. Only the visitor's work survives.
let current = initialState("rainwater");
const listeners = new Set<() => void>();

export const irrigationSession = {
  read: () => current,
  write(next: State) {
    if (next === current || next.id !== "rainwater") return;
    current = next;
    listeners.forEach((notify) => notify());
  },
  subscribe(notify: () => void) {
    listeners.add(notify);
    return () => {
      listeners.delete(notify);
    };
  },
};

export function irrigate(action: Action) {
  irrigationSession.write(reduce(current, action));
}
