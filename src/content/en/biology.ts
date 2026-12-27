// Original readings for the diagrams. Educational draft, pending review.
// Human circulation was checked against NHLBI's illustrated overview and blood flow.
// https://www.nhlbi.nih.gov/health/heart/anatomy
// https://www.nhlbi.nih.gov/health/heart/blood-flow
export const organs = {
  body: {
    name: "Body tissues",
    detail: "Blood gives up oxygen to body tissues.",
    hint: "Follow the blue vessel from the body to the right atrium.",
  },
  ra: {
    name: "Right atrium",
    detail: "The right atrium receives blood from the body.",
    hint: "Follow the valve down to the right ventricle.",
  },
  rv: {
    name: "Right ventricle",
    detail: "The right ventricle pumps blood into the pulmonary arteries.",
    hint: "Follow the blue branch to the lungs.",
  },
  lungs: {
    name: "Lungs",
    detail: "In the lungs, blood picks up oxygen and releases carbon dioxide.",
    hint: "The red pulmonary veins lead to the left atrium.",
  },
  la: {
    name: "Left atrium",
    detail: "Oxygen-rich blood enters the left atrium from the lungs.",
    hint: "The next chamber is below the left atrium. Choose the left ventricle.",
  },
  lv: {
    name: "Left ventricle",
    detail: "The left ventricle sends oxygen-rich blood into the aorta.",
    hint: "Trace the red arch back to the body tissues.",
  },
};

// Color-enhanced leaf cell diagram, based on cell functions in OpenStax Biology 2e, §4.3.
// https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells
export const structures = {
  wall: {
    name: "Cell wall",
    detail: "The firm cell wall supports the cell and helps it keep its shape.",
    appearance: "a thick boundary between neighboring cells",
    pin: "A",
  },
  nucleus: {
    name: "Nucleus",
    detail: "The nucleus contains most of the cell’s DNA.",
    appearance: "a round violet body near the edge",
    pin: "B",
  },
  vacuole: {
    name: "Central vacuole",
    detail:
      "The central vacuole stores water. Its pressure helps keep the leaf firm.",
    appearance: "the large pale space inside the cell",
    pin: "C",
  },
  chloroplast: {
    name: "Chloroplast",
    detail: "Chloroplasts use energy from light to make sugars.",
    appearance: "one of the small green ovals",
    pin: "D",
  },
};
