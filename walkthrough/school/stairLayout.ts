// Both scenes and Clara's foot placements share these measurements in metres.
export const offset = 0.93;
export const rise = 0.175,
  tread = 0.29,
  steps = 11;
export const first = 1.8,
  run = tread * (steps - 1),
  turn = first + run,
  landing = 1.76;
export const midHeight = rise * steps,
  floor = midHeight * 2;
