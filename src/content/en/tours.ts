import type { MaterialId } from "../../domain/material";
import type { ProjectId } from "./community";

type Stop = {
  title: string;
  caption: string;
  // Seconds into the same recording, measured at the pause between voices.
  reply?: { at: number; caption: string };
  activity?: { id: MaterialId | ProjectId; label: string };
};

// Editorial drafts for families. The captions are also the full recording scripts.
// Kokoro 1.0, 0.98×, -18 LUFS. Clara uses af_heart. The replies use the same
// voices as the lessons. US English uses af_sarah (Aisha), af_bella (Ella),
// af_kore (Olivia). UK English uses bf_emma (Sofia), bf_lily (Mia), bf_alice (Anna).
export const stops = {
  welcome: {
    title: "One school, six rooms",
    caption:
      "As we walk through the school, look for one thing in each room that a child can do independently.",
  },
  nido: {
    title: "Room to move",
    caption: "Sofia, why leave so much space on the mat?",
    reply: {
      at: 2.802,
      caption:
        "A baby needs room to turn. I’ll put down one soft ball, then wait and watch.",
    },
  },
  shapes: {
    title: "The shape puzzle",
    caption: "Mia, how does a toddler know a piece fits?",
    reply: {
      at: 2.713,
      caption:
        "It settles flat. I’ll show you how the edges of these three shapes help the child decide.",
    },
  },
  cubes: {
    title: "The Pink Tower",
    caption: "Aisha, why are all ten cubes pink?",
    reply: {
      at: 2.445,
      caption:
        "Keeping the colour the same draws attention to size. Watch how I choose the first cube.",
    },
  },
  coasts: {
    title: "The World Puzzle Map",
    caption: "Ella, what do children notice as they lift a continent?",
    reply: {
      at: 3.319,
      caption:
        "Often it’s the shape of the coast. Let’s compare South America and Africa across the Atlantic.",
    },
  },
  halves: {
    title: "Fraction insets",
    caption: "Anna, can we see why two quarters make a half?",
    reply: {
      at: 3.054,
      caption:
        "Yes. Both circles are the same size. I’ll lift out one half so we can test the quarters.",
    },
  },
  leaf: {
    title: "Inside a plant cell",
    caption: "Olivia, what are the students studying from the garden?",
    reply: {
      at: 3.23,
      caption:
        "A leaf. This model of a single cell helps us find details we look for under a microscope.",
    },
  },
  movement: {
    title: "Room to move",
    caption:
      "Look at the open floor under the mobile. From here, a baby can watch, turn, and reach. What would catch your eye from the mat?",
  },
  table: {
    title: "A place at the table",
    caption:
      "A plate, a cup, a spoon. Everything is within reach, so a toddler can help prepare the table for a meal.",
    activity: { id: "table-setting", label: "Set the table" },
  },
  tower: {
    title: "The Pink Tower",
    caption:
      "Follow the edges of these ten cubes from bottom to top. If two cubes traded places, where would your eye stop?",
    activity: { id: "pink-tower", label: "Build the tower" },
  },
  map: {
    title: "Questions on a map",
    caption:
      "Two children might start here by fitting the continents into place. A question about a coastline could send them to the bookshelves.",
    activity: { id: "world-puzzle-map", label: "Explore the map" },
  },
  research: {
    title: "Finding evidence",
    caption:
      "Imagine following a river from its source to the sea. Which books would you choose? How could you show a classmate what you found?",
  },
  rain: {
    title: "Rain harvest",
    caption:
      "The garden needs water. Can these two tanks hold the rain that comes off the roof? The students can test their plan before a shower.",
    activity: { id: "rainwater", label: "Test the tanks" },
  },
  garden: {
    title: "The school garden",
    caption:
      "Here are the beds that need the water. A student can measure a bed, decide how much to give it, and see what happens to the soil.",
    activity: { id: "rainwater", label: "Water the beds" },
  },
  transfer: {
    title: "A moment to watch",
    caption:
      "Imagine a child moving objects between these bowls, one at a time. Before offering help, watch what the child tries next.",
    activity: { id: "transferring", label: "Try transferring" },
  },
  cylinders: {
    title: "Let the fit speak",
    caption:
      "Perhaps the last cylinder is too wide for the opening. Leave a little time. The child may go back and compare the other cylinders.",
    activity: { id: "cylinder-blocks", label: "Match cylinders" },
  },
  pour: {
    title: "After a spill",
    caption:
      "At breakfast, leave a small cloth beside the pitcher. If water spills, pause. Would the child like a hand, or a chance to wipe it up?",
    activity: { id: "pouring", label: "Try pouring" },
  },
  rods: {
    title: "Counting by touch",
    caption:
      "Find the rod with three sections. Touch each section as you count. The whole rod stands for three.",
    activity: { id: "number-rods", label: "Count the rods" },
  },
  pairs: {
    title: "Odd or even?",
    caption:
      "Place five counters in pairs below the numeral five. One is left on its own. What changes if you try six?",
    activity: { id: "cards-counters", label: "Arrange counters" },
  },
  fractions: {
    title: "Two ways to make a half",
    caption:
      "How much of a circle do two quarters cover? Try sliding both pieces into the space left by one half.",
    activity: { id: "fraction-insets", label: "Compare fractions" },
  },
  frame: {
    title: "Time for one button",
    caption:
      "With a dressing frame, a child can practice a single button again and again, without the hurry of getting ready to go out.",
    activity: { id: "dressing-frame", label: "Try the buttons" },
  },
} satisfies Record<string, Stop>;

export type StopId = keyof typeof stops;
export type Tour = { title: string; route: StopId[] };

export const tours: Tour[] = [
  {
    title: "Virtual tour",
    route: [
      "welcome",
      "nido",
      "shapes",
      "cubes",
      "coasts",
      "halves",
      "leaf",
      "garden",
    ],
  },
  {
    title: "What can a three-year-old explore?",
    route: ["frame", "tower", "pour"],
  },
  { title: "When should I help?", route: ["transfer", "cylinders", "pour"] },
  {
    title: "How does Montessori teach math?",
    route: ["rods", "pairs", "fractions"],
  },
  {
    title: "How does independent work change with age?",
    route: ["movement", "table", "tower", "map", "research", "rain"],
  },
];

export function tourStop(id: StopId): Stop {
  return stops[id];
}
