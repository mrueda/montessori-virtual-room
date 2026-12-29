import { expect, test, type Page } from "@playwright/test";

function controls(page: Page, touch = false) {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const press = async (...names: string[]) => {
    for (const name of names) {
      if (touch) await button(name).tap();
      else await button(name).click();
    }
  };
  return { button, press };
}

test("adolescent projects lead to the rabbit enclosure and the schoolyard harvest", async ({
  page,
}, info) => {
  test.setTimeout(90_000);
  const { button, press } = controls(page, info.project.use.hasTouch);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("walkthrough/?age=12-18y");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
  await press("Projects", "Rabbit care and genetics");
  const rabbits = page.getByRole("dialog", { name: "Rabbit enclosure" });
  await expect(rabbits).toBeVisible({ timeout: 30_000 });
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("place") === "yard",
  );
  await expect(
    rabbits.getByRole("combobox", { name: "Classroom" }),
  ).toHaveValue("12-18y");
  await press("Play rabbit movement");
  await expect(button("Pause rabbit movement")).toBeVisible();
  await press("Pause rabbit movement");
  await expect(button("Play rabbit movement")).toBeVisible();
  await rabbits.getByText("Enlarge the ruler").click();
  await rabbits.getByLabel("Ear length in millimetres").fill("86");
  await press("Plot length");
  await expect(rabbits.getByRole("status")).toContainText(
    "Recorded in mm · 86",
  );
  await press("Genes");
  await expect(rabbits.getByRole("status")).toContainText(
    "25% of a brown base",
  );
  await rabbits.getByLabel("Parent 1").selectOption("bb");
  await expect(rabbits.getByRole("status")).toContainText(
    "50% of a brown base",
  );
  await press(
    "Care rota",
    "Friday",
    "Observe both rabbits",
    "Help clean the shelter",
  );
  await expect(button("Help clean the shelter")).toBeEnabled();
  await press(
    "Replace soiled bedding",
    "Help clean the shelter",
    "Refill the water bowl",
    "Fill the hay rack",
    "Wash hands",
  );
  await expect(button("Friday, recorded")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("Rabbit care")).toBeFocused();

  await press("Planting");
  const garden = page.getByRole("dialog", { name: "School garden" });
  const month = garden.getByLabel("Sowing month");
  await month.selectOption("1");
  await expect(button("Prepare a shallow row")).toHaveCount(0);
  await month.selectOption("4");
  await expect(garden).toContainText("Apr sowing → May harvest");
  await press("Prepare a shallow row", "Sow seed in spot 2");
  await expect(button("Sow seed in spot 2")).toBeDisabled();
  await expect(button("Cover lightly")).toHaveCount(0);
  await press(
    "Sow seed in spot 1",
    "Sow seed in spot 3",
    "Cover lightly",
    "Water gently",
    "Check the shoots",
    "Harvest radishes",
  );
  await expect(garden).toContainText("€4.50");
  await garden.getByLabel("Keep for school meals").press("ArrowRight");
  await expect(garden).toContainText("€3.25");
  await garden.getByText("Plan a school lunch").click();
  await expect(garden).toContainText("3 servings for 6");
  await garden.getByLabel("Keep for school meals").press("ArrowRight");
  await expect(garden).toContainText("6 servings for 6");
  await expect(garden).toContainText("€2.00");
  await press("Return to schoolyard");
  await expect(button("Planting")).toBeFocused();
  expect(errors).toEqual([]);
});

test("lightweight classrooms offer animal coverings, daily care and transplanting", async ({
  page,
}, info) => {
  const { button, press } = controls(page, info.project.use.hasTouch);
  await page.goto("#/room/3-6y");
  await expect(button("Visit the rabbits")).toBeVisible();
  await expect(button("School garden")).toHaveCount(0);
  await press("Visit the rabbits", "Scales");
  await expect(button("Next animal")).toHaveCount(0);
  await press("Fur", "Next animal", "Feathers", "Next animal", "Scales");
  const rabbits = page.getByRole("dialog", { name: "Rabbit enclosure" });
  await expect(rabbits).toContainText("Each animal has its covering");
  await rabbits
    .getByRole("combobox", { name: "Classroom" })
    .selectOption("6-9y");
  await press(
    "Observe both rabbits",
    "Replace soiled bedding",
    "Refill the water bowl",
    "Fill the hay rack",
    "Wash hands",
  );
  await expect(rabbits.getByRole("status")).toContainText(
    "your hands are clean",
  );
  await press("Start again");
  await expect(button("Observe both rabbits")).toBeEnabled();
  await press("Back to classroom");
  await page.getByLabel("Change classroom").selectOption("9-12y");
  await press(
    "School garden",
    "Loose-leaf lettuce",
    "Sow in a seed tray",
    "Water the tray",
    "Harden off seedlings",
    "Make planting holes",
    "Plant seedling in spot 1",
    "Plant seedling in spot 3",
    "Plant seedling in spot 2",
    "Firm and water",
    "Harvest leaves",
  );
  const garden = page.getByRole("dialog", { name: "School garden" });
  await expect(garden.getByRole("status")).toContainText("harvest basket");
  await expect(garden.getByLabel("Keep for school meals")).toHaveCount(0);
  await press("Back to classroom");
  await expect(garden).toHaveCount(0);
  await expect(page.getByLabel("Change classroom")).toHaveValue("9-12y");
  await expect(page.locator("canvas")).toHaveCount(0);
});
