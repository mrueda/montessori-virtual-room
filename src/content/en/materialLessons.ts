import type { Presentation } from "./presentations";

// These short family presentations use the exercises and examples from
// the material catalogue. Each caption is the full script for its clip.
type Part = [title: string, caption: string];
type Script = [Part, Part, Part, Part];

function lesson(
  id: string,
  title: string,
  age: Presentation["age"],
  presenter: Presentation["presenter"],
  script: Script,
): Presentation {
  return {
    title,
    age,
    presenter,
    steps: script.map(([title, caption], i) => ({
      title,
      caption,
      audio: "audio/presentations/" + id + "-" + (i + 1) + ".mp3",
    })),
  };
}

export const materialLessons = {
  transferring: lesson("transferring", "Bowl Transferring", "18m-3y", "Mia", [
    [
      "An empty bowl",
      "One bowl holds six balls. I leave the other empty so the next movement is easy to see.",
    ],
    [
      "Lift and release",
      "I take one ball, lift it over the rim and lower it into the empty bowl. I open my fingers and let go.",
    ],
    [
      "Follow the movement",
      "Watch the space that opens in the first bowl. I keep going, one ball at a time, until that bowl is empty.",
    ],
    [
      "Leave time to repeat",
      "A toddler may want to move everything straight back again. Leave both bowls within reach and give them time.",
    ],
  ]),
  "table-setting": lesson("table-setting", "Table Setting", "18m-3y", "Mia", [
    [
      "A place for a snack",
      "Here is one way we set a place for a snack. A child can see where each object goes on the mat.",
    ],
    [
      "Start with the plate",
      "I hold the plate at the edges. I lower it onto the large circle, then set the glass above it to the right.",
    ],
    [
      "Finish the place",
      "The spoon goes beside the plate. I fold the napkin and lay it on the other side. Now the place is ready.",
    ],
    [
      "A real contribution",
      "How do you set the table at home? A child might begin by bringing everyone a napkin for a shared meal.",
    ],
  ]),
  pouring: lesson("pouring", "Pouring Exercise", "3-6y", "Aisha", [
    [
      "Water on a tray",
      "Here is a small pitcher and a cup. Watch the space between the spout and the rim of the cup.",
    ],
    [
      "Find the centre",
      "I take the handle, lift the pitcher and bring the spout over the cup. Only then do I begin to tilt.",
    ],
    [
      "Follow the stream",
      "As the cup fills, I watch the stream. When it stops, I turn the pitcher upright, pause for the last drop and set it down.",
    ],
    [
      "A small spill",
      "At home I leave a cloth beside the tray. A spill gives a child a reason to stop, wipe the tray and try again.",
    ],
  ]),
  "dressing-frame": lesson(
    "dressing-frame",
    "Dressing Frame",
    "3-6y",
    "Aisha",
    [
      [
        "One fastening at a time",
        "Here we can practise a button without the hurry of getting dressed. Look at the slit in the fabric beside each button.",
      ],
      [
        "Open the frame",
        "I hold the fabric beside the hole. I turn the button onto its edge and ease it through. When all four are free, I open both sides.",
      ],
      [
        "Close the frame",
        "I bring the two sides together. I line up each button with its hole, slide the edge through, and bring the button flat.",
      ],
      [
        "A button on a coat",
        "On a coat, you might leave the last button for the child. If the edges look uneven, give them a moment to notice.",
      ],
    ],
  ),
  "red-rods": lesson("red-rods", "Red Rods", "3-6y", "Aisha", [
    [
      "A change in length",
      "These ten red rods are all the same thickness. Look along the mat and see which one reaches furthest.",
    ],
    [
      "One straight edge",
      "I take the longest rod first. I place the next longest below it and line up their left ends.",
    ],
    [
      "Follow the other ends",
      "Each time, I look for the longest rod still waiting. When I finish, follow the steps on the right with your eyes.",
    ],
    [
      "Comparing lengths",
      "Try laying a few wooden spoons side by side. What do you notice when you line up the ends of their handles?",
    ],
  ]),
  "broad-stair": lesson("broad-stair", "Broad Stair", "3-6y", "Aisha", [
    [
      "The square ends",
      "Each of these brown prisms is the same length. Look at the square ends. Which prism is thickest?",
    ],
    [
      "Compare the thickness",
      "I start with the thickest prism. I bring the next thickest alongside it and line up the ends.",
    ],
    [
      "Look along the stair",
      "I place each thinner prism against the last one. Look along the ends. Does the stair go down in even steps?",
    ],
    [
      "Time to look",
      "A child can look from the side or run a hand along a real stair. If one step looks unusual, let them explore it.",
    ],
  ]),
  "number-rods": lesson("number-rods", "Number Rods", "3-6y", "Aisha", [
    [
      "Lengths we can count",
      "Each coloured section is as long as the shortest rod. Let’s look closely at the first three rods.",
    ],
    [
      "A small stair",
      "I bring out the rod with three sections, then the shorter two. I line up the red ends.",
    ],
    [
      "One touch per section",
      "I start at the red end of the longest of these three rods. One. Two. Three. The whole rod is three.",
    ],
    [
      "Count together",
      "Choose another rod. Touch each section once as you count together. Say the last number again for the whole rod.",
    ],
  ]),
  "movable-alphabet": lesson(
    "movable-alphabet",
    "Movable Alphabet",
    "3-6y",
    "Aisha",
    [
      [
        "Listen to a word",
        "Here is a picture of the sun. Let’s say the word slowly together. Sun. Listen for the sounds in order.",
      ],
      [
        "The first sound",
        "Sun. I listen to the beginning. I find the letter for that first sound in the box and lay it on the mat.",
      ],
      [
        "Build the word",
        "I listen again for the sound in the middle, then for the sound at the end. I place a letter for each sound. Sun.",
      ],
      [
        "The child’s own words",
        "A child can compose a word before writing it with a pencil. Let the child choose another word that matters to them.",
      ],
    ],
  ),
  "metal-insets": lesson("metal-insets", "Metal Insets", "3-6y", "Aisha", [
    [
      "A frame and its inset",
      "Here is a metal frame with a round opening. The blue circle fits exactly inside it. Watch the point of my pencil.",
    ],
    [
      "Inside the frame",
      "I steady the frame and move the red pencil along its inside edge. I lift the frame to see where the line meets itself.",
    ],
    [
      "Around the inset",
      "I place the blue inset over the circle. With a second pencil I follow the outside edge, then lift the inset to compare the lines.",
    ],
    [
      "Drawing within a line",
      "Next, a child can fill the space with lines of their own. A real pencil lets them feel the edge and vary their pressure.",
    ],
  ]),
  "land-water-forms": lesson(
    "land-water-forms",
    "Land and Water Forms",
    "3-6y",
    "Aisha",
    [
      [
        "Two landforms",
        "Look at the same outline in these two trays. In one it rises above the base. In the other it makes a hollow.",
      ],
      [
        "An island",
        "I pour water into the low part of the first tray. The water goes all the way around the land. This is an island.",
      ],
      [
        "A lake",
        "Now I pour water into the hollow in the second tray. Land goes all the way around the water. This is a lake.",
      ],
      [
        "Look for the boundary",
        "Find a lake or an island on a map together. Follow the edge with a finger. What is on each side?",
      ],
    ],
  ),
  "cards-counters": lesson(
    "cards-counters",
    "Cards and Counters",
    "3-6y",
    "Aisha",
    [
      [
        "Two neighbouring numbers",
        "The cards run from one to ten. Let’s look closely at five and six. I’ll count out one counter at a time.",
      ],
      [
        "Five",
        "Below five I place the counters in pairs. Two pairs use four counters. The fifth sits in the middle on its own.",
      ],
      [
        "Six",
        "Now I count six. Each counter has a partner. Look at the path between the pairs. Six is even, and five is odd.",
      ],
      [
        "Look for a pattern",
        "Try the full row. Where can a finger pass between the two columns without meeting a counter?",
      ],
    ],
  ),
  "stamp-game": lesson("stamp-game", "Stamp Game", "6-9y", "Ella", [
    [
      "Adding with stamps",
      "Here are two numbers in stamps. One thousand two hundred and thirty-four, and two thousand one hundred and twenty-three. Let’s put them together.",
    ],
    [
      "Units and tens",
      "I remove the divider. I bring three units up to the four units, then join two tens to three tens. Each stamp stays in its own column.",
    ],
    [
      "Hundreds and thousands",
      "I combine the hundreds and then the thousands. I can read three thousands, three hundreds, five tens and seven units.",
    ],
    [
      "Record the sum",
      "The sum is three thousand three hundred and fifty-seven. After recording it, compare each digit with its column of stamps.",
    ],
  ]),
  checkerboard: lesson(
    "checkerboard",
    "Checkerboard Multiplication",
    "9-12y",
    "Anna",
    [
      [
        "Twenty-three times twelve",
        "Twenty-three is along the bottom. Twelve is on the right. I can think of twelve as two units and one ten.",
      ],
      [
        "Two units of the multiplier",
        "I take three twice in the units square and two twice in the tens square. Together these bars represent forty-six.",
      ],
      [
        "One ten of the multiplier",
        "One row up, each square is worth ten times as much. I place three tens and two hundreds. Then I bring equal place values together along the diagonals.",
      ],
      [
        "Read the product",
        "We have two hundreds, seven tens and six units. How would you show why forty-six plus two hundred and thirty makes two hundred and seventy-six?",
      ],
    ],
  ),
  "constructive-triangles": lesson(
    "constructive-triangles",
    "Constructive Triangles",
    "6-9y",
    "Ella",
    [
      [
        "Two edges to follow",
        "Look at the black line on each triangle. Let’s see what happens when we bring two lines of the same length together.",
      ],
      [
        "Join the green triangles",
        "I turn one green triangle and slide it towards the other. When the two black edges meet, I can see a square.",
      ],
      [
        "Change the triangle",
        "These grey triangles are longer in one direction. I turn and slide again. What is different about the rectangle they make?",
      ],
      [
        "Explore another pair",
        "Choose another pair. Before you bring the marked edges together, trace them with your fingers and imagine the outline they might make.",
      ],
    ],
  ),
};
