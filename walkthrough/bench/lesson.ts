import { materialSession } from "../../src/activities/shared/materialSession";
import type { MaterialId } from "../../src/domain/material";
import type { Surface } from "./surface";
type Model<S, A> = {
  initialState: (order?: number) => S;
  restoreState?: (state: S) => S;
  restart?: (s: S) => S;
  reduce: (s: S, a: A) => S;
  isComplete: (s: S) => boolean;
  checkWork: (s: S) => string;
  session?: { read: () => S; write: (s: S) => void };
};
export function lesson<S, A>(
  model: Model<S, A>,
  draw: (p: Surface, state: S, act: (...actions: A[]) => void) => void,
  steps: A[][] | ((s: S) => A[][]),
) {
  return (
    surface: Surface,
    refresh: () => void,
    order?: number,
    id?: MaterialId,
  ) => {
    const work = id ? materialSession(id, model) : undefined;
    const session = model.session ?? work;
    // A demonstration starts fresh and must never overwrite shared work.
    let state = session?.read() ?? model.initialState(order),
      step = -1,
      saved = state,
      at = 0;
    let example: A[][] = [];
    let lastStep = 0;
    const startOver = () => model.restart?.(state) ?? model.initialState();
    function act(...actions: A[]) {
      if (step !== -1) return;
      state = actions.reduce(model.reduce, state);
      session?.write(state);
      refresh();
    }
    function demo() {
      if (step === -1) {
        saved = state;
        state = startOver();
        example = typeof steps === "function" ? steps(state) : steps;
        step = 0;
        lastStep = performance.now();
        at = lastStep + 1150;
      } else {
        step = -1;
        state = saved;
      }
      refresh();
    }
    return {
      demo,
      dispose: work?.flush,
      reset() {
        step = -1;
        state = startOver();
        session?.write(state);
        refresh();
      },
      tick(t: number) {
        if (step < 0 || t < at) return;
        if (step === example.length) {
          demo();
          return;
        }
        state = example[step++].reduce(model.reduce, state);
        lastStep = t;
        at = t + (step === example.length ? 2350 : 1490);
        refresh();
      },
      get motion() {
        if (step < 0) return;
        return { step, count: example.length, start: lastStep, end: at };
      },
      get nextStep() {
        return at;
      },
      render(checking: boolean) {
        draw(surface, state, act);
        const complete = model.isComplete(state);
        return {
          complete,
          demo: step !== -1,
          check: !checking || complete ? "" : model.checkWork(state),
        };
      },
    };
  };
}
