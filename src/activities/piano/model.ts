const notes = [
  "G4",
  "G♯4",
  "A4",
  "A♯4",
  "B4",
  "C5",
  "C♯5",
  "D5",
  "D♯5",
  "E5",
  "F5",
  "F♯5",
  "G5",
] as const;
export type Note = (typeof notes)[number];

// Opening melody lines from public-domain scores. Offsets in "lengths" use
// zero-based note positions. Unmarked notes last one unit at practice tempo.
export type Tune = {
  title: string;
  notes: readonly Note[];
  period: number;
  lengths: Record<number, number>;
  line: number;
};
export const tunes: Tune[] = [
  // Beethoven, WoO 59. Right hand from the upbeat through the first A.
  // Ludwig Nohl, Neue Briefe Beethovens, Stuttgart, 1867, p. 28.
  // https://commons.wikimedia.org/wiki/File:Beethoven_WoO_59_Erstausgabe.png
  {
    title: "Für Elise",
    notes: ["E5", "D♯5", "E5", "D♯5", "E5", "B4", "D5", "C5", "A4"],
    period: 295,
    lengths: { 8: 2 },
    line: 9,
  },
  // Theme of Mozart K.265, Ah, vous dirai-je, maman, transposed from C to G.
  // Breitkopf & Härtel, 1878, plate W.A.M. 265, p. 36.
  // https://imslp.org/wiki/Special:ReverseLookup/24784
  {
    title: "Twinkle, Twinkle",
    notes: [
      "G4",
      "G4",
      "D5",
      "D5",
      "E5",
      "E5",
      "D5",
      "C5",
      "C5",
      "B4",
      "B4",
      "A4",
      "A4",
      "G4",
    ],
    period: 405,
    lengths: { 6: 2, 13: 2 },
    line: 7,
  },
  // Beethoven, Symphony No. 9, Op. 125, IV. Opening of the low strings’
  // joy theme transposed from D to G. Breitkopf & Härtel, 1864, plate B.9.
  // https://imslp.org/wiki/Special:ReverseLookup/516486
  {
    title: "Ode to Joy",
    notes: [
      "B4",
      "B4",
      "C5",
      "D5",
      "D5",
      "C5",
      "B4",
      "A4",
      "G4",
      "G4",
      "A4",
      "B4",
      "B4",
      "A4",
      "A4",
    ],
    period: 405,
    lengths: { 12: 1.5, 13: 0.5, 14: 2 },
    line: 8,
  },
];
export const titles = tunes.map((tune) => tune.title);

let white = 0;
export const keys = notes.map((note, index) => {
  const sharp = note.includes("♯");
  const center = sharp ? white : white++ + 0.5;
  const shortcut = "AWSEDFTGYHJIK"[index];
  return {
    note,
    sharp,
    center,
    shortcut,
    frequency: 440 * 2 ** ((index - 2) / 12),
    label: "Play " + note.replace("♯", " sharp "),
  };
});
export const keyFor = (note: Note) => keys.find((key) => key.note === note)!;
export type Mode = "practice" | "free" | "match";
export type State = {
  tune: Tune;
  mode: Mode;
  target?: Note;
  last?: Note;
  step: number;
};
export function initialState(tune = tunes[0]): State {
  return { tune, mode: "practice", step: 0 };
}
export function expected(state: State): Note | undefined {
  return state.mode === "practice"
    ? state.tune.notes[state.step]
    : state.target;
}
export function isComplete(state: State) {
  return state.mode === "practice"
    ? state.step === state.tune.notes.length
    : state.mode === "match" && !!state.target && state.last === state.target;
}
export function press(state: State, note: Note): State {
  return {
    ...state,
    last: note,
    step:
      state.step +
      Number(state.mode === "practice" && expected(state) === note),
  };
}

export function message(state: State, check = false) {
  const next = expected(state);
  if (isComplete(state)) {
    if (state.mode === "match")
      return "The tones match. You found " + state.target + ".";
    return (
      "You played the opening of " +
      state.tune.title +
      ". Listen again or play freely."
    );
  }
  if (state.mode === "free")
    return state.last
      ? "You played " + state.last + ". Explore another key."
      : "Play any key. The small letters show keyboard shortcuts.";
  if (state.mode === "match" && !check) {
    if (!state.last) return "Find the key that sounds like the tone you heard.";
    return (
      "You played " +
      state.last +
      ". Listen again or try a " +
      (keyFor(state.last).frequency > keyFor(next!).frequency
        ? "lower"
        : "higher") +
      " key."
    );
  }
  const key = keyFor(next!);
  return (
    (state.mode === "match" ? "The reference is " : "Next key ") +
    key.note +
    " · tap the highlighted key or press " +
    key.shortcut +
    "."
  );
}
