import { centres, helix } from "./shapes";

// Original explanatory text for a schematic model of a photosynthetic leaf
// cell. Draft for educator review. The references are also in the 2D notes.
export const sources = [
  [
    "Cell structure · OpenStax",
    "https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells",
  ],
  [
    "Membrane systems · OpenStax",
    "https://openstax.org/books/biology-2e/pages/4-4-the-endomembrane-system-and-proteins",
  ],
  ["Chromatin · NHGRI", "https://www.genome.gov/genetics-glossary/Chromatin"],
  [
    "Double helix · NHGRI",
    "https://www.genome.gov/genetics-glossary/Double-Helix",
  ],
] as const;

export const layers = {
  cell: {
    title: "Leaf cell",
    parts: [
      "wall",
      "membrane",
      "vacuole",
      "chloroplast",
      "mitochondrion",
      "golgi",
      "er",
      "nucleus",
    ],
    next: "Open nucleus",
    hint: "Touch a part or its name. Open the nucleus to explore the DNA inside.",
  },
  nucleus: {
    title: "Inside the nucleus",
    parts: ["envelope", "nucleolus", "chromatin"],
    next: "Reveal DNA",
    hint: "Follow the threads of chromatin around the darker nucleolus.",
  },
  dna: {
    title: "DNA close-up",
    parts: ["strands", "pairs"],
    next: "Whole cell",
    hint: "Here is one tiny stretch of DNA, greatly enlarged. Turn the model to follow the two strands.",
  },
} as const;

export type Layer = keyof typeof layers;
export type Part = (typeof layers)[Layer]["parts"][number];
type Feature = {
  name: string;
  detail: string;
  color: string;
  // Position on the cutaway relative to its centre, hit size and pointing height.
  pin: [x: number, z: number, width: number, depth: number, y: number];
};

export const parts: Record<Part, Feature> = {
  wall: {
    name: "Cell wall",
    color: "#89ac59",
    pin: [-90, -203, 180, 51, 61],
    detail:
      "The firm outer layer contains cellulose. It supports the cell as water presses outward.",
  },
  membrane: {
    name: "Cell membrane",
    color: "#26685b",
    pin: [256, 8, 52, 124, 53],
    detail:
      "This thin boundary just inside the wall controls what enters or leaves the cell.",
  },
  vacuole: {
    name: "Central vacuole",
    color: "#91d6c6",
    pin: [85, -8, 198, 155, 44],
    detail: "Water stored in this large compartment helps keep the leaf firm.",
  },
  chloroplast: {
    name: "Chloroplast",
    color: "#518b37",
    pin: [128, -132, 105, 68, 64],
    detail:
      "Stacks of green membranes capture light energy. The chloroplast uses it to make sugars.",
  },
  mitochondrion: {
    name: "Mitochondrion",
    color: "#d66e43",
    pin: [-19, 132, 89, 61, 60],
    detail:
      "Folds in the inner membrane provide space for reactions that help turn energy from food into ATP.",
  },
  golgi: {
    name: "Golgi apparatus",
    color: "#c9963f",
    pin: [130, 131, 135, 80, 57],
    detail:
      "These curved stacks modify and sort proteins and lipids, then package them in small sacs.",
  },
  er: {
    name: "Rough ER",
    color: "#5578ad",
    pin: [-207, 32, 75, 135, 64],
    detail:
      "Ribosomes on the rough endoplasmic reticulum make proteins that enter its folds.",
  },
  nucleus: {
    name: "Nucleus",
    color: "#8461ac",
    pin: [-128, 9, 118, 118, 94],
    detail:
      "Most of the cell’s DNA is here. Open the nucleus for a closer look.",
  },
  envelope: {
    name: "Nuclear envelope",
    color: "#8461ac",
    pin: [184, -41, 90, 150, 69],
    detail:
      "Two membranes surround the nucleus. Pores let selected molecules pass through.",
  },
  nucleolus: {
    name: "Nucleolus",
    color: "#553676",
    pin: [-28, 17, 119, 108, 99],
    detail: "This dense region assembles the building blocks of ribosomes.",
  },
  chromatin: {
    name: "Chromatin",
    color: "#a15382",
    pin: [-73, -102, 166, 80, 68],
    detail:
      "These fine threads are DNA packed with proteins. Reveal DNA to see the shape of one molecule.",
  },
  strands: {
    name: "DNA strands",
    color: "#6353a2",
    pin: [-145, 0, 110, 125, 120],
    detail:
      "Two strands twist around one another in a double helix. The outside rails are sugar and phosphate.",
  },
  pairs: {
    name: "Base pairs",
    color: "#cc7742",
    pin: [0, 0, 95, 92, 100],
    detail:
      "Each rung links two bases. Adenine pairs with thymine, and cytosine with guanine.",
  },
};
export type Action = Part | "turn" | "zoom" | "back" | "reset";
export type State = {
  layer: Layer;
  selected?: Part;
  seen: Part[];
  turn: number;
};
export function initialState(): State {
  return { layer: "cell", seen: [], turn: 0 };
}
export function reduce(s: State, a: Action): State {
  if (a === "reset") return initialState();
  if (a === "turn") return { ...s, turn: (s.turn + 1) % 12 };
  if (a === "zoom" || a === "back") {
    const layer =
      a === "back"
        ? s.layer === "dna"
          ? "nucleus"
          : "cell"
        : s.layer === "cell"
          ? "nucleus"
          : s.layer === "nucleus"
            ? "dna"
            : "cell";
    return { ...s, layer, selected: undefined, turn: 0 };
  }
  if (!layers[s.layer].parts.some((part) => part === a)) return s;
  return {
    ...s,
    selected: a,
    seen: s.seen.includes(a) ? s.seen : [...s.seen, a],
  };
}
export const isComplete = (s: State) =>
  s.seen.length === Object.keys(parts).length;
export function checkWork(s: State) {
  for (const layer of [s.layer, "cell", "nucleus", "dna"] as const) {
    const next = layers[layer].parts.find((p) => !s.seen.includes(p));
    if (next) {
      const location = {
        cell: "in the leaf cell",
        nucleus: "inside the nucleus",
        dna: "in the DNA close-up",
      };
      const name = parts[next].name.replace(/^[A-Z](?=[a-z])/, (c) =>
        c.toLowerCase(),
      );
      return `Explore the ${name} ${location[layer]}.`;
    }
  }
  return "You’ve explored the leaf cell, its nucleus and its DNA.";
}
export function message(s: State) {
  const part = s.selected && parts[s.selected];
  const note = part ? part.name + " · " + part.detail : layers[s.layer].hint;
  return isComplete(s) ? "Exploration complete. " + note : note;
}
export function controls(s: State): [Action, string][] {
  const actions: [Action, string][] = [
    ["turn", "Turn model"],
    ["zoom", layers[s.layer].next],
  ];
  if (s.layer === "nucleus") actions.push(["back", "Whole cell"]);
  if (s.layer === "dna") actions.push(["back", "Back to nucleus"]);
  return actions;
}

export const demoSteps: (Part | "zoom")[] = [
  ...layers.cell.parts,
  "zoom",
  ...layers.nucleus.parts,
  "zoom",
  ...layers.dna.parts,
];

// A turn rotates the section around the vertical axis on its stand. The DNA
// model spins about the length of the helix, exposing the opposite strand.
export function view(s: State) {
  const angle = (s.turn * Math.PI) / 6;
  const sin = Math.sin(angle),
    cos = Math.cos(angle);
  const scale =
    s.layer === "cell"
      ? Math.min(1, 237 / (Math.abs(sin) * 224 + Math.abs(cos) * 149 + 69))
      : 1;
  return { angle, sin, cos, scale };
}
export function point(s: State, id: Part, copy = 0) {
  let [x, z, w, d, y] = parts[id].pin;
  const { angle, sin, cos, scale } = view(s);
  if (id === "strands") {
    // Follow the rail nearest the viewer, even when the helix is turned over.
    [x, z, y] = helix(4 / 22, angle, 0);
    if (y < 90) [x, z, y] = helix(4 / 22, angle, 1);
    return { x, z, w, d, y: y + 9 };
  }
  if (id === "pairs") {
    // Pick a central rung facing the viewer instead of one seen edge-on.
    const rung = [11, 12, 10, 13, 9].find(
      (i) => Math.abs(helix(i / 22, angle, 0)[2] - 90) < 27,
    )!;
    const a = helix(rung / 22, angle, 0),
      b = helix(rung / 22, angle, 1);
    return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, w, d, y };
  }
  if (id === "chloroplast" || id === "mitochondrion") {
    const [u, v, rotation] = centres[id][copy];
    x = u;
    z = v;
    if (Math.abs(rotation) > Math.PI / 4) [w, d] = [d, w];
  }
  return {
    x: (x * cos - z * sin) * scale,
    z: (x * sin + z * cos) * scale,
    w: (w * Math.abs(cos) + d * Math.abs(sin)) * scale,
    d: (w * Math.abs(sin) + d * Math.abs(cos)) * scale,
    y: y * scale,
  };
}
export function targets(s: State, id: Part) {
  const count =
    id === "chloroplast" || id === "mitochondrion" ? centres[id].length : 1;
  return Array.from({ length: count }, (_, index) => ({
    ...point(s, id, index),
    label: "Inspect " + parts[id].name + (index ? " " + (index + 1) : ""),
  }));
}
