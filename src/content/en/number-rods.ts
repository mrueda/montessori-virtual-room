export const numberRodSource =
  "https://www.nienhuis.com/us/product/number-rods/500_002700/";
export const numberRodFeedback = {
  countStart:
    "Begin at the red end. Touch each section once, saying a number as you move.",
  countCompare:
    "Your touch path repeats or skips a section. Compare the marks, then count again from the red end if you wish.",
  countComplete:
    "Each section has one touch in sequence. Say the final number again to name the whole quantity. You can repeat with this rod or choose another.",
  countContinue:
    "Your touches follow the sections from the red end. There are untouched sections to explore.",
  orderStart:
    "The rods are on the tray. Begin with the longest when you want to build the stair.",
  orderCompare:
    "Compare the rod lengths and the red ends. Returning a rod lets you try another arrangement.",
  orderComplete:
    "The rods form an ordered stair, changing by one section at each step.",
  orderContinue:
    "The placed rods descend in length. Compare the remaining rods before choosing the next one.",
};
export const quantityCopy = {
  title: "Explore a quantity",
  introduction:
    "Choose one rod. Start at its red end and touch each section once as you count aloud. Begin with a small set and explore more when ready.",
  choose: "Rod to explore",
  undo: "Undo last touch",
  repeat: "Count this rod again",
  name: "Show this quantity’s name",
  note: "The touch marks show your path, including repeated or skipped sections. Use Check my work for an observation. A guide introduces the spoken number names; touching the screen does not assess understanding.",
  words: [
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
  ],
  label: (i: number) => `Touch section ${i + 1}`,
  count: (n: number) => `${n} ${n === 1 ? "touch" : "touches"} on this rod`,
};
