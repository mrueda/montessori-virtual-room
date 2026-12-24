const biology = {
  area: "Biology lab",
};
export const projects = {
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
export const projectIds = Object.keys(projects) as ProjectId[];
export const isProject = (id: string): id is ProjectId =>
  Object.hasOwn(projects, id);
