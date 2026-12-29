/** Apply the material's own actions to a fresh arrangement for each replay. */
export function movementExample<S, A>(
  initial: () => S,
  reduce: (state: S, action: A) => S,
  present: (step: (caption: string, ...actions: A[]) => void) => void,
) {
  return () => {
    let state = initial();
    const steps: { caption: string; state: S }[] = [];
    present((caption, ...actions) => {
      state = actions.reduce(reduce, state);
      steps.push({ caption, state });
    });
    return steps;
  };
}
