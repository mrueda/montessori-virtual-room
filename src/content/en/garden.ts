export const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
export const gardenNote =
  "A model for an outdoor bed in a mild UK climate. These dates are examples for the chosen varieties. Check the seed packet, local weather and soil before planting. Yields, prices and costs are fictional.";
export const crops = {
  radish: {
    title: "Salad radish",
    start: "Sow seeds",
    months: [3, 4, 5, 6, 8],
    weeks: 5,
    season:
      "Choose spring, early summer or late summer. In hot, dry weather radishes may flower before the roots swell.",
    sow: "Make a shallow row, 1 cm deep. Set the seeds 5 cm apart.",
    ready: "Pull the roots while they are crisp, about 2.5 cm across.",
    kitchen: "Wash the roots and slice them into a school salad with an adult.",
    dish: "radish salad",
    servings: 3,
    unitLabel: "bunch",
    unit: "bunches",
    price: 125,
    cost: 300,
    yield: 6,
    source: "https://www.rhs.org.uk/vegetables/radishes/grow-your-own",
  },
  lettuce: {
    title: "Loose-leaf lettuce",
    start: "Transplant seedlings",
    months: [3, 4, 5, 6, 7],
    weeks: 6,
    season:
      "Sow under cover in spring or early summer. Let the young plants adjust to outdoor conditions before planting out.",
    sow: "Start seeds in a tray. When the seedlings are ready, space the plugs 20 cm apart and keep each crown above the soil.",
    ready: "Pick the outer leaves first and leave the centre growing.",
    kitchen: "Wash the leaves and make lettuce wraps for the school lunch.",
    dish: "lettuce wraps",
    servings: 2,
    unitLabel: "portion",
    unit: "portions",
    price: 90,
    cost: 360,
    yield: 9,
    source: "https://www.rhs.org.uk/vegetables/lettuce/grow-your-own",
  },
} as const;
export type Crop = keyof typeof crops;
export const growingSteps = {
  radish: [
    "Prepare a shallow row",
    "Sow three seeds",
    "Cover lightly",
    "Water gently",
    "Check the shoots",
    "Harvest radishes",
  ],
  lettuce: [
    "Sow in a seed tray",
    "Water the tray",
    "Harden off seedlings",
    "Make planting holes",
    "Set three plugs",
    "Firm and water",
    "Harvest leaves",
  ],
};
