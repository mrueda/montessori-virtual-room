// Parent presentations, pending educator review. The captions are the full
// English recording scripts. Olivia narrates while Aisha demonstrates.
export type PresentationId = "cylinder-blocks" | "color-tablets";

export const presentations: Record<
  PresentationId,
  { title: string; steps: { title: string; caption: string; audio: string }[] }
> = {
  "cylinder-blocks": {
    title: "Cylinder Blocks",
    steps: [
      {
        title: "A place to choose",
        caption:
          "I’m Olivia, the assistant. Aisha, the Montessori guide, has prepared a table where a child can choose to work with the cylinder block.",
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
    steps: [
      {
        title: "An invitation to look",
        caption:
          "I’m Olivia, the assistant. Aisha, the Montessori guide, has laid out color tablets so a child can choose to explore matching colors.",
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
};
