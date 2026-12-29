/** Captions for the lightweight, step-by-step material examples. */
export const movements = {
  tower: {
    choose: "Look for the largest cube on the mat.",
    start: "Place it in the middle to begin the tower.",
    next: "Choose the largest cube left. Center it gently on top.",
    finish: "Set the smallest cube at the very top. Look down each side.",
  },
  rods: {
    choose: "Compare the rods. Find the longest.",
    start: "Lay the longest rod along the edge of the mat.",
    next: "Take the longest one left. Line up the left ends.",
    finish: "Place the shortest rod. Follow the steps with your eyes.",
  },
  stair: {
    choose: "Find the thickest prism.",
    start: "Place it at the edge of the mat.",
    next: "Place the next thickest prism beside it, with the ends even.",
    finish: "Set down the thinnest prism. Notice the steps.",
  },
  number: {
    count: "Choose the rod with three sections. Begin at the red end.",
    touches: ["One.", "Two.", "Three."],
    name: "The whole rod is three.",
  },
  transferring: {
    choose: "Pick up one object from the left bowl.",
    start: "Carry it across. Lower it into the right bowl.",
    next: "Move one more object, holding it gently.",
    finish: "Place the last object. Look inside both bowls.",
  },
  cylinders: {
    lift: "Lift the cylinder by its knob and place it on the mat.",
    choose: "Look at the base of the cylinder and compare the openings.",
    fit: "Lower it into the opening that matches.",
    finish: "Return the last cylinder. Look along the top of the block.",
  },
  puzzle: {
    lift: (shape: string) => `Lift the ${shape} by its knob.`,
    choose: (shape: string) => `Look for the outline of the ${shape}.`,
    fit: (shape: string) => `Lower the ${shape} into its opening.`,
  },
  dressing: {
    open: "Ease one button through its buttonhole.",
    separate: "Open the two sides of the fabric.",
    join: "Bring the edges together. Line up the buttons and buttonholes.",
    close: "Slip one button back through its hole and lay the fabric flat.",
  },
  tablets: {
    choose: (color: string) =>
      `Hold the ${color} tablet by its edges. Look for its twin.`,
    fit: "Place them side by side and compare the colors.",
    finish: "Place the last pair. Look along the three pairs.",
  },
  pouring: {
    lift: "Lift the small pitcher by its handle.",
    position: "Bring the spout above the cup.",
    tilt: "Tip the pitcher until the water begins to flow.",
    flow: [
      "Watch the stream.",
      "Keep the spout over the cup.",
      "Notice the water level rising.",
      "Let the last drops fall.",
    ],
    upright: "Slowly bring the pitcher upright.",
    finish: "Return the pitcher to its place on the tray.",
  },
};
