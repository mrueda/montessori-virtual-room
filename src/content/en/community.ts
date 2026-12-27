const biology = {
  area: "Biology lab",
  lab: true,
};
export const projects = {
  "anatomy-lab": {
    ...biology,
    title: "Human Anatomy Lab",
    brief:
      "Trace a drop of blood from the body through the heart and lungs, then back to the body.",
    note: "The right side of the heart faces you on the left of the drawing. Blue marks blood with less oxygen and red marks blood with more. Blood itself is always red. This diagram simplifies the vessels and shows the two circuits separately. Why do the pulmonary arteries carry blood low in oxygen?",
  },
  "plant-cell": {
    ...biology,
    title: "Plant Cell Lab",
    brief:
      "Look closely at one leaf cell. Change the magnification, bring the drawing into focus and explore four structures.",
    note: "This virtual microscope uses an enlarged, color-enhanced drawing. In a real leaf, the nucleus and the edge of the vacuole can be hard to distinguish. Compare the repeating outlines at low magnification with the details inside a single cell.",
  },
  "cell-model": {
    ...biology,
    title: "Inside a plant cell",
    brief:
      "Explore a leaf cell, open the nucleus and follow a strand of chromatin down to the DNA double helix.",
    note: "The cutaway uses colour and changes of scale to show structures too small to see in the microscope activity. Most of the cell’s DNA is in its nucleus. Chloroplasts and mitochondria also contain some DNA of their own.",
  },
  light: {
    ...biology,
    title: "Light and growth",
    brief:
      "Keep one seedling under overhead light. Move the other lamp and compare the shoots over four simulated days.",
    note: "Try reversing the lamp halfway through. Which part of the stem responds? In many young shoots the shaded side elongates faster. The shapes and time scale are illustrative.",
  },
  gravity: {
    ...biology,
    title: "Gravity and growth",
    brief:
      "Turn one pot on its side. Keep the control upright and use diffuse light for both. Observe four simulated days.",
    note: "The old stem turns with the pot. Observe the direction of new shoot growth relative to gravity. The shapes and time scale are illustrative.",
  },

  "field-notes": {
    title: "Field notebook",
    area: "Study",
    brief:
      "Record the proportions of sand, silt and clay in two samples. Which garden bed has the greater share of sand?",
    note: "The marked layers are from the soil study. Compare each layer with the total depth of sediment. In a 50 mm sample, a 5 mm layer accounts for one tenth of the sediment. Ask how two equal depths could represent different percentages.",
  },
  "data-plots": {
    title: "Working with data",
    area: "Computer studio",
    brief:
      "Thursday’s garden notebook says 24 L. Correct the record and compare the three charts.",
    note: "The bars show irrigation by day. The line follows temperature through the week. Each dot in the scatter plot pairs one day’s temperature with its water use. The records are simulated. A pattern in these six observations alone cannot tell us what caused it.",
  },
  spreadsheet: {
    title: "Harvest spreadsheet",
    area: "Computer studio",
    brief:
      "Calculate sales and net income for apples. Fill the formulas down for pears, then change the quantity sold.",
    note: "The unit price is per kilogram. Sales depend on the weight sold, while the example holds costs fixed. Compare net income for the two fruits. What happens when the costs change too?",
  },
  piano: {
    title: "Piano",
    area: "Music room",
    brief:
      "Choose a tune and listen to its opening. Follow the keys, then try the phrase yourself.",
    note: "Try the neighbouring notes in Für Elise, the opening leap in Twinkle, Twinkle or the steps in Ode to Joy. Listen for repetitions before playing. Match a tone lets you practise finding a single pitch by ear.",
  },
  rainwater: {
    title: "Rain harvest",
    area: "Garden engineering",
    brief:
      "Capture a 10 mm shower on a 10 m² roof. Allow 20% for losses. Supply two garden beds without overflow.",
    note: "One millimetre of rain on one square metre gives one litre. Compare the expected yield with the barrel capacity before the shower. The beds have different areas and each needs 10 L per square metre in this scenario.",
  },
  market: {
    title: "Farm shop",
    area: "Community enterprise",
    brief:
      "Weigh a customer’s apples, then make change from €5. The empty bowl weighs 120 g.",
    note: "Tare subtracts the container’s mass. Let the student check the scale, the price per kilogram and the coins. Try another order or compare the takings with the cost of growing and packing the fruit.",
  },
};
export type ProjectId = keyof typeof projects;
export type CommunityProject = "light" | "gravity" | "rainwater" | "market";
export type LabId = "anatomy-lab" | "plant-cell";
export const isLab = (id: string): id is LabId =>
  id === "anatomy-lab" || id === "plant-cell";
export const inScienceLab = (id: ProjectId) => "lab" in projects[id];
export const projectIds = Object.keys(projects) as ProjectId[];
export const isProject = (id: string): id is ProjectId =>
  Object.hasOwn(projects, id);
