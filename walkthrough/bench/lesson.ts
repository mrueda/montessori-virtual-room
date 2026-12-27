import type { Surface } from "./surface";
type Model<S, A> = {
  initialState: () => S;
  reduce: (s: S, a: A) => S;
  isComplete: (s: S) => boolean;
  checkWork: (s: S) => string;
  session?: { read: () => S; write: (s: S) => void };
};
export function lesson<S, A>(
  model: Model<S, A>,
  draw: (p: Surface, state: S, act: (...actions: A[]) => void) => void,
  example: A[][],
) {
  return (surface: Surface, refresh: () => void) => {
    // A demonstration starts fresh and must never overwrite shared work.
    let state = model.session?.read() ?? model.initialState(),
      step = -1,
      saved = state,
      at = 0;
    function act(...actions: A[]) {
      if (step !== -1) return;
      state = actions.reduce(model.reduce, state);
      model.session?.write(state);
      refresh();
    }
    function demo() {
      if (step === -1) {
        saved = state;
        state = model.initialState();
        step = 0;
        at = performance.now() + 450;
      } else {
        step = -1;
        state = saved;
      }
      refresh();
    }
    return {
      demo,
      reset() {
        step = -1;
        state = model.initialState();
        model.session?.write(state);
        refresh();
      },
      tick(t: number) {
        if (step < 0 || t < at) return;
        if (step === example.length) {
          demo();
          return;
        }
        state = example[step++].reduce(model.reduce, state);
        at = t + (step === example.length ? 1750 : 800);
        refresh();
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
