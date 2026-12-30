import { test, expect } from "@playwright/test";

test("prepare a garden salad and set two picnic places", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("walkthrough/?place=yard");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 55000 });
  const press = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 15000 });
  await press("Kitchen");
  await press("Garden salad");
  for (const action of [
    "Harvest lettuce",
    "Harvest radishes",
    "Wash hands",
    "Rinse vegetables",
    "Tear lettuce",
    "Add radishes",
    "Toss salad",
    "Serve salad and sit down",
  ])
    await press(action);
  await press("Across the bench");
  await expect(
    page.getByText("Give each person a mat on the tabletop."),
  ).toBeVisible();
  for (let seat = 0; seat < 2; seat++)
    for (const choice of [
      "On the table",
      "Center of the mat",
      "Left of the plate",
      "Right of the plate",
      "Upper right",
    ])
      await press(choice);
  await expect(
    page.getByText("Both places are set. Enjoy your salad!"),
  ).toBeVisible();
  await press("Stand up");
  await expect(
    page.getByRole("dialog", { name: "Garden to table" }),
  ).toHaveCount(0);
});
