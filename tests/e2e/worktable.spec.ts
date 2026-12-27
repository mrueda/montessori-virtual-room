import { test, expect, type Page } from "@playwright/test";

type Worktable = {
  page: Page;
  press: (...steps: string[]) => Promise<void>;
  take: (name: string) => Promise<void>;
};

// Keep each set of materials independent so a slow software renderer does
// not exhaust the time for every activity in a room in one long visit.
function worktable(
  age: string,
  title: string,
  run: (table: Worktable) => Promise<void>,
) {
  test(`worktable in ${age} · ${title}`, async ({ page }, info) => {
    test.setTimeout(180000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const press = async (...steps: string[]) => {
      for (const name of steps) {
        const b = page.getByRole("button", { name, exact: true });
        if (info.project.use.hasTouch) await b.tap({ timeout: 6000 });
        else await b.click({ timeout: 6000 });
      }
    };
    await page.goto("walkthrough/?age=" + age);
    await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30000 });
    const take = async (name: string) => {
      await press("Materials", name, "Take to table");
      await expect(page.locator(".bench-hit:visible").first()).toBeVisible();
    };
    await run({ page, press, take });
    expect(errors).toEqual([]);
    await expect(page.getByLabel("Change classroom")).toHaveValue(age);
  });
}

worktable(
  "18m-3y",
  "transferring, shapes and table setting",
  async ({ press, take }) => {
    await take("Bowl Transferring");
    for (let i = 1; i <= 6; i++)
      await press("Pick up ball " + i, "Place in right bowl");
    await press("Put away");
    await take("Three-Shape Puzzle");
    for (const x of ["circle", "square", "triangle"])
      await press("Lift " + x, "Select " + x, "Try " + x + " opening");
    await press("Put away");
    await take("Table Setting");
    await press("Fold napkin");
    for (const x of ["plate", "spoon", "glass", "napkin"])
      await press("Select " + x, "Place at " + x);
    await press("Put away");
  },
);

worktable(
  "3-6y",
  "alphabet, geography and drawing",
  async ({ page, press, take }) => {
    await take("Movable Alphabet");
    await press(
      "Choose a",
      "Letter space 1",
      "Show me",
      "Return to my work",
      "Letter space 1 a",
      "Return letter",
      "Put away",
    );
    await take("Land and Water Forms");
    await press(
      "Pick up pitcher",
      "Pour into Island",
      "Pour into Lake",
      "Set down",
      "Put away",
    );
    await take("World Puzzle Map");
    for (const x of [
      "Asia",
      "Africa",
      "Europe",
      "Australia",
      "Antarctica",
      "North America",
      "South America",
    ])
      await press("Lift " + x, "Fit " + x);
    await press("Put away");
    await take("Metal Insets");
    const box = (await page.getByLabel("Drawing paper").boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5, {
      steps: 5,
    });
    await page.mouse.up();
    await press("Finish", "Put away");
  },
);

worktable("3-6y", "rods and broad stair", async ({ press, take }) => {
  for (const name of ["Red Rods", "Broad Stair", "Number Rods"]) {
    await take(name);
    for (let i = 10; i >= 1; i--)
      await press(
        "Select " + (name.includes("Stair") ? "prism " : "rod ") + i,
        "Place on mat",
      );
    await press("Put away");
  }
});

worktable("6-9y", "stamp game addition", async ({ page, press, take }) => {
  await take("Stamp Game · Addition");
  for (const [r, n] of ["1234", "2123"].entries())
    for (let c = 0; c < 4; c++)
      for (let j = 0; j < +n[c]; j++)
        await press("Add " + 10 ** (3 - c) + " row " + (r + 1));
  await press("Combine");
  await page.getByLabel("Answer").fill("3357");
  await press("Put away");
});

worktable("6-9y", "cards and counters", async ({ press, take }) => {
  await take("Cards and Counters");
  for (let i = 1; i <= 10; i++) {
    await press("Choose " + i, "Card position " + i);
    for (let j = 0; j < i; j++)
      await press(
        "Column " +
          i +
          " row " +
          (Math.floor(j / 2) + 1) +
          " " +
          (j % 2 ? "right" : j === i - 1 ? "middle" : "left"),
      );
  }
  await press("Put away");
});

worktable(
  "9-12y",
  "triangles, fractions and multiplication",
  async ({ page, press, take }) => {
    await take("Constructive Triangles · Shape Study");
    for (const [id, n] of [
      [2, 3],
      [4, -3],
      [6, 4],
    ]) {
      await press("Triangle " + id);
      for (let i = 0; i < Math.abs(n); i++)
        await press(n < 0 ? "Turn left" : "Turn right");
      await press("Bring together");
    }
    await press("Put away");
    await take("Fraction Insets · Equivalence");
    await press("Choose 1/4", "Place fraction", "Place fraction", "Put away");
    await take("Checkerboard Multiplication");
    for (const [i, n, m] of [
      [1, 3, 2],
      [2, 2, 2],
      [10, 3, 1],
      [11, 2, 1],
    ]) {
      await press("Square " + i, "Bead bar " + n);
      for (let j = 0; j < m; j++) await press("Add bar");
    }
    await press("Gather");
    await page.getByLabel("Answer").fill("276");
    await press("Put away");
  },
);

test("drag rods and numerals directly onto the work mat", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "Direct pointer dragging");
  test.setTimeout(90000);
  await page.goto("walkthrough/?age=3-6y");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const take = async (name: string) => {
    for (const label of ["Materials", name, "Take to table"])
      await button(label).click();
  };
  await take("Red Rods");
  const rod = button("Select rod 10");
  await rod.hover();
  const bounds = (await rod.boundingBox())!;
  await page.mouse.down();
  await page.mouse.move(
    bounds.x + bounds.width * 1.65,
    bounds.y + bounds.height / 2,
    { steps: 6 },
  );
  await page.mouse.up();
  await expect(button("Return rod 10")).toBeVisible();
  await button("Return to the room").click();
  await take("Cards and Counters");
  await button("Choose 1").dragTo(button("Card position 1"), { steps: 6 });
  await expect(button("Column 1 row 1 middle")).toBeVisible();
});
