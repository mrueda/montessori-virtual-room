import type { AgeGroupId } from "../../domain/material";

// Shared by the classroom catalogue, schoolyard and the lightweight view.
// These are adaptations for the virtual school, pending educator review.
export const rabbitWork = {
  "0-18m": {
    group: "Nido",
    title: "Watch the rabbits",
    note: "Share a quiet moment. Follow one small movement and wait for the infant to look away or return.",
  },
  "18m-3y": {
    group: "Infant Community",
    title: "Soft and rough",
    note: "Name one texture at a time. Offer clean, large fabric samples under supervision. Let the child explore before offering the contrast.",
  },
  "3-6y": {
    group: "Children’s House",
    title: "Animal coverings",
    note: "Name each animal, invite the child to find a covering, then let them recall its name. The picture on each card gives a way to check.",
  },
  "6-9y": {
    group: "Lower Elementary",
    title: "Daily rabbit care",
    note: "Invite the child to observe first, replenish supplies with an adult and leave the space ready for the next person.",
  },
  "9-12y": {
    group: "Upper Elementary",
    title: "The care rota",
    note: "Plan the work for a whole week. Compare the daily checks with the deeper weekly clean. Arrange adult cover for weekends and holidays.",
  },
  "12-18y": {
    group: "Adolescent Community",
    title: "Variation and inheritance",
    note: "Share responsibility for the rabbits. Use simulated records to investigate a population without disturbing or breeding animals.",
  },
} satisfies Record<AgeGroupId, { group: string; title: string; note: string }>;

export const animalCards = [
  {
    name: "Rabbit",
    coat: "Fur",
    clue: "Look closely at the fine hairs on the rabbit’s cheek.",
    fact: "The rabbit’s fur helps keep it warm. Rabbits are mammals.",
  },
  {
    name: "Hen",
    coat: "Feathers",
    clue: "Look at the overlapping plumes on the wing.",
    fact: "The hen has feathers on her wings and body. Hens are birds.",
  },
  {
    name: "Goldfish",
    coat: "Scales",
    clue: "Look for the rows of small, overlapping plates.",
    fact: "The goldfish has scales along its sides. They help protect its body.",
  },
] as const;

export const observations = [
  { label: "Ears", description: "Two long ears. One turns to listen." },
  {
    label: "Nose",
    description: "A little nose twitches. Can you see the whiskers?",
  },
  {
    label: "Fur",
    description:
      "Brown fur and a soft cream cheek. Look for the white stripe on the other rabbit.",
  },
] as const;

export const textures = [
  {
    label: "Soft",
    object: "Fur",
    description:
      "Look at the soft fur. Stroke a fleecy cloth gently with a finger.",
  },
  {
    label: "Rough",
    object: "Bark",
    description:
      "Look at the rough bark of a tree. Feel the ridges of a corduroy cloth.",
  },
] as const;

export const routine = {
  watch: {
    title: "Observe both rabbits",
    done: "Both rabbits are alert and eating. In real life, tell an adult if anything looks unusual.",
  },
  clean: {
    title: "Replace soiled bedding",
    done: "The damp straw is out. Clean, dry bedding is in place.",
  },
  deep: {
    title: "Help clean the shelter",
    done: "The adult has cleaned and dried the shelter. The rabbits can return.",
  },
  water: {
    title: "Refill the water bowl",
    done: "The clean bowl is full of fresh water.",
  },
  hay: {
    title: "Fill the hay rack",
    done: "Both rabbits have hay to eat throughout the day.",
  },
  wash: {
    title: "Wash hands",
    done: "Hands washed with soap and water. The care record is ready.",
  },
};
export const careNote =
  "Practise here. In person, an adult supervises, manages waste and cleaning products, and checks food and water every day. Wash hands with soap and water after care.";

export const science = {
  length:
    "Ear length is continuous. Between two measurements there can be another, even if the ruler rounds it. Genes and growing conditions can both influence size.",
  pigment:
    "In this sample, the base pigment is either black or brown. These distinct groups show discontinuous variation. Other genes can change the colour and pattern we actually see.",
  genes:
    "A gene can have different versions called alleles. In this simplified example, each rabbit inherits one TYRP1 allele from each parent. One B gives a black base. Two b alleles give a brown base.",
  evolution:
    "Evolution is a change in inherited characteristics of a population across generations. A shift in allele frequency can result from chance, migration or natural selection. The counts alone can’t tell us which.",
  selection:
    "If an inherited difference helps individuals leave more offspring in a particular environment, its frequency can rise over generations. This is natural selection.",
};
