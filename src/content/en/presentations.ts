import type { AgeGroupId } from "../../domain/material";
import { staff } from "./assistant";
import { materialLessons } from "./materialLessons";

// Spoken lessons for families. The captions are also the recording scripts.
// Keep the interaction and room separate so a visitor can try a lesson
// without losing their current work on the classroom table.
export const classroomGuides = {
  Sofia: { role: "Nido guide", home: "Lisbon" },
  Mia: { role: "Infant Community guide", home: "Florence" },
  Aisha: { role: "Montessori guide" },
  Ella: { role: "Elementary guide" },
  Anna: { role: "Upper Elementary guide", home: "Vienna" },
  Olivia: { role: staff.olivia.role },
  Luca: { role: staff.luca.role },
} as const;
export type Presenter = keyof typeof classroomGuides;

export type Presentation = {
  title: string;
  age: AgeGroupId;
  presenter: Presenter;
  steps: { title: string; caption: string; audio: string }[];
};
export const presentations = {
  "cylinder-blocks": {
    title: "Cylinder Blocks",
    age: "3-6y",
    presenter: "Aisha",
    steps: [
      {
        title: "A place to choose",
        caption:
          "I’m Clara, the assistant. Aisha, the Montessori guide, has prepared a table where a child can choose to work with the cylinder block.",
        audio: "audio/presentations/cylinders-choice.mp3",
      },
      {
        title: "Watch the fingers",
        caption:
          "Aisha takes each cylinder by its knob and lifts it straight up. Watch as she sets all ten in a line.",
        audio: "audio/presentations/cylinders-lift.mp3",
      },
      {
        title: "Let the fit give a clue",
        caption:
          "Aisha matches each cylinder to an opening by diameter. Give a child time to notice the fit before offering help.",
        audio: "audio/presentations/cylinders-fit.mp3",
      },
      {
        title: "Try it with lids",
        caption:
          "At home, set out a few empty containers with their lids beside them. Let your child feel which lid fits each rim.",
        audio: "audio/presentations/cylinders-home.mp3",
      },
    ],
  },
  "color-tablets": {
    title: "Color Tablets",
    age: "3-6y",
    presenter: "Aisha",
    steps: [
      {
        title: "An invitation to look",
        caption:
          "I’m Clara, the assistant. Aisha, the Montessori guide, has laid out color tablets so a child can choose to explore matching colors.",
        audio: "audio/presentations/colors-choice.mp3",
      },
      {
        title: "A pair of reds",
        caption:
          "Aisha holds the white ends and places the two red tablets side by side.",
        audio: "audio/presentations/colors-red.mp3",
      },
      {
        title: "Time to compare",
        caption:
          "Watch quietly as Aisha pairs the blues and yellows. If a child asks for help, show one pair and wait.",
        audio: "audio/presentations/colors-pairs.mp3",
      },
      {
        title: "A basket of socks",
        caption:
          "At home, offer a few pairs of plain socks in different colors. Let your child pick them up and bring matching colors together.",
        audio: "audio/presentations/colors-home.mp3",
      },
    ],
  },
  nido: {
    title: "A place to move",
    age: "0-18m",
    presenter: "Sofia",
    steps: [
      {
        title: "Room for movement",
        caption:
          "Welcome to the Nido. I’m Sofia. I’ll show you how an adult can prepare an open space, then leave time for a baby to respond.",
        audio: "audio/presentations/nido-choice.mp3",
      },
      {
        title: "One object",
        caption:
          "I set down one soft ball where it can be seen. Notice how much space I leave around it.",
        audio: "audio/presentations/nido-first.mp3",
      },
      {
        title: "A quiet pause",
        caption:
          "Now I move my hand away. I watch for a glance, a reach, or a pause, without moving the baby’s hand.",
        audio: "audio/presentations/nido-second.mp3",
      },
      {
        title: "Follow the child",
        caption:
          "During time together at home, notice what holds your baby’s attention. A small movement might be the start of a conversation.",
        audio: "audio/presentations/nido-home.mp3",
      },
    ],
  },
  "shape-puzzle": {
    title: "Shape puzzle",
    age: "18m-3y",
    presenter: "Mia",
    steps: [
      {
        title: "An invitation to look",
        caption:
          "I’m Mia. Here are three wooden shapes. Before naming them, I’ll show how each one fits its own opening.",
        audio: "audio/presentations/shapes-choice.mp3",
      },
      {
        title: "Lift by the knob",
        caption:
          "I lift the circle by its knob and place it beside the board. Watch where I leave the square and triangle.",
        audio: "audio/presentations/shapes-first.mp3",
      },
      {
        title: "Look at the edges",
        caption:
          "I compare the edges with the empty spaces. When a piece fits, it settles flat without any force.",
        audio: "audio/presentations/shapes-second.mp3",
      },
      {
        title: "Give time to turn",
        caption:
          "If a child turns the same piece several times, wait. They may be finding out which way the corners need to go.",
        audio: "audio/presentations/shapes-home.mp3",
      },
    ],
  },
  "pink-tower": {
    title: "Pink Tower",
    age: "3-6y",
    presenter: "Aisha",
    steps: [
      {
        title: "Ten cubes on a mat",
        caption:
          "I’m Aisha. All ten cubes are the same colour. Look at what changes as your eyes move from one cube to another.",
        audio: "audio/presentations/tower-choice.mp3",
      },
      {
        title: "A broad base",
        caption:
          "I look across the mat for the largest cube. Each time I choose the largest one left and centre it on the one below.",
        audio: "audio/presentations/tower-first.mp3",
      },
      {
        title: "Look along the edges",
        caption:
          "Notice the ledge around each new cube. I slow down as the tower grows and use my fingertips for the smallest cubes.",
        audio: "audio/presentations/tower-second.mp3",
      },
      {
        title: "Step back and look",
        caption:
          "Let the child look at the tower from several sides. A surprising edge can invite another look and another attempt.",
        audio: "audio/presentations/tower-home.mp3",
      },
    ],
  },
  "world-puzzle-map": {
    title: "World Puzzle Map",
    age: "6-9y",
    presenter: "Ella",
    steps: [
      {
        title: "Two coastlines",
        caption:
          "I’m Ella, the elementary guide. Let’s find two continents on opposite sides of the Atlantic Ocean. First, look for the pink piece.",
        audio: "audio/presentations/map-choice.mp3",
      },
      {
        title: "South America",
        caption:
          "I lift South America by its knob. Follow the curve of its eastern coast with your eyes. Can you see that curve in the opening?",
        audio: "audio/presentations/map-first.mp3",
      },
      {
        title: "Across the Atlantic",
        caption:
          "Now I lift Africa. Look at the bend in its western coast. Compare it with the eastern coast of South America.",
        audio: "audio/presentations/map-second.mp3",
      },
      {
        title: "Follow a question",
        caption:
          "Try finding the same two coasts in an atlas. What questions would you ask about the ocean between them?",
        audio: "audio/presentations/map-home.mp3",
      },
    ],
  },
  "fraction-insets": {
    title: "Fraction insets",
    age: "9-12y",
    presenter: "Anna",
    steps: [
      {
        title: "Different names, equal area",
        caption:
          "I’m Anna. These two circles are the same size, but one is divided into halves and the other into quarters.",
        audio: "audio/presentations/fractions-choice.mp3",
      },
      {
        title: "Fill the space",
        caption:
          "I lift one half. Watch as I move two quarters into the opening. Look for an uncovered space or an overlap.",
        audio: "audio/presentations/fractions-first.mp3",
      },
      {
        title: "Compare and restore",
        caption:
          "Two quarters cover exactly the same area as one half. I return each piece to its own frame.",
        audio: "audio/presentations/fractions-second.mp3",
      },
      {
        title: "From pieces to symbols",
        caption:
          "After comparing the pieces, invite the child to write the two fractions. Which other fractions might cover the same area?",
        audio: "audio/presentations/fractions-home.mp3",
      },
    ],
  },
  "cell-model": {
    title: "Inside a plant cell",
    age: "12-18y",
    presenter: "Olivia",
    steps: [
      {
        title: "A leaf cell in relief",
        caption:
          "I’m Olivia. I teach in the adolescent community. This enlarged model shows details of a leaf cell. The colours help us tell the structures apart.",
        audio: "audio/presentations/cell-choice.mp3",
      },
      {
        title: "Find the nucleus",
        caption:
          "I’m pointing to the purple nucleus. It holds most of this cell’s DNA. Look at its size and its position beside the large vacuole.",
        audio: "audio/presentations/cell-first.mp3",
      },
      {
        title: "Find the chloroplasts",
        caption:
          "Follow the pointer to the smaller green chloroplasts. These capture energy from light. How many can you find around the edge?",
        audio: "audio/presentations/cell-second.mp3",
      },
      {
        title: "Change the scale",
        caption:
          "Open the model and look inside the nucleus. Explore the chromatin, then zoom in again to see the two strands of DNA.",
        audio: "audio/presentations/cell-home.mp3",
      },
    ],
  },
  ...materialLessons,
} satisfies Record<string, Presentation>;
export type PresentationId = keyof typeof presentations;
export const presentationIds = Object.keys(presentations) as PresentationId[];
export const roomLessons = {
  "0-18m": "nido",
  "18m-3y": "shape-puzzle",
  "3-6y": "pink-tower",
  "6-9y": "world-puzzle-map",
  "9-12y": "fraction-insets",
  "12-18y": "cell-model",
} as const satisfies Record<AgeGroupId, PresentationId>;
export function roomPresenter(age: AgeGroupId, activity?: string) {
  if (age === "12-18y" && activity === "market") return "Luca";
  return presentations[roomLessons[age]].presenter;
}

export function isPresentation(id: string): id is PresentationId {
  return Object.hasOwn(presentations, id);
}

// The same material can stay in a second room. Use its own guide for
// the introduction, voice, gestures and return to independent work.
function inRoom(id: PresentationId, age: AgeGroupId, firstLine?: string) {
  const { title, steps } = presentations[id];
  return {
    age,
    title,
    presenter: roomPresenter(age),
    steps: steps.map(({ title, caption }, i) => ({
      title,
      caption: i === 0 && firstLine ? firstLine : caption,
      audio: "audio/presentations/" + id + "-" + age + "-" + (i + 1) + ".mp3",
    })),
  } satisfies Presentation;
}

export const otherRooms: Partial<Record<PresentationId, Presentation>> = {
  "table-setting": inRoom("table-setting", "3-6y"),
  pouring: inRoom("pouring", "18m-3y"),
  "world-puzzle-map": inRoom(
    "world-puzzle-map",
    "3-6y",
    "I’m Aisha. Here are two pieces of the world map, on opposite sides of the Atlantic Ocean. Let’s find the pink one first.",
  ),
  "cards-counters": inRoom("cards-counters", "6-9y"),
  "fraction-insets": inRoom(
    "fraction-insets",
    "6-9y",
    "I’m Ella. These two circles are the same size, but one is divided into halves and the other into quarters.",
  ),
  "constructive-triangles": inRoom("constructive-triangles", "9-12y"),
  checkerboard: inRoom("checkerboard", "6-9y"),
};

export function presentationFor(
  id: PresentationId,
  age: AgeGroupId,
): Presentation | undefined {
  const main = presentations[id];
  if (main.age === age) return main;
  const other = otherRooms[id];
  if (other?.age === age) return other;
}
