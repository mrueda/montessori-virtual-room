import { expect, test } from "@playwright/test";

test("the five in-room materials can be worked with and put away", async ({
  page,
}, info) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  async function press(name: string) {
    const target = button(name);
    if (info.project.use.hasTouch) await target.tap();
    else await target.click();
  }
  async function take(name: string) {
    await press("Materials");
    await press(name);
    await press(name === "Pink Tower" ? "Go to the mat" : "Take to table");
  }
  await page.goto("#/room/3-6y");
  await page
    .getByRole("link", { name: "Walk through the 3D classroom" })
    .click();
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30000 });
  await press("Room sounds");
  await take("Dressing Frame");
  for (let i = 1; i <= 4; i++) await press("Unfasten button " + i);
  await press("Open fabric");
  await press("Show me");
  await press("Return to my work");
  await press("Join fabric");
  for (let i = 1; i <= 4; i++) await press("Fasten button " + i);
  await press("Put away");
  await take("Pouring Exercise");
  await press("Lift pitcher");
  const tilt = page.getByRole("slider", { name: "Tilt pitcher" });
  await tilt.press("End");
  await expect(page.locator(".message")).toContainText("upright");
  await press("Upright");
  await press("Return pitcher");
  await press("Wipe tray");
  await press("Start again");
  await press("Lift pitcher");
  await press("Move over cup");
  await tilt.press("End");
  await expect(page.locator(".message")).toContainText("upright", {
    timeout: 30000,
  });
  await press("Upright");
  await press("Return pitcher");
  await press("Put away");
  await take("Color Tablets");
  for (const color of ["yellow", "red", "blue"]) {
    await press("Choose " + color + " tablet 1");
    await press("Choose " + color + " tablet 2");
  }
  await press("Put away");
  await take("Cylinder Blocks");
  for (let i = 1; i <= 10; i++) await press("Lift cylinder " + i);
  for (let i = 1; i <= 10; i++) {
    await press("Pick up cylinder " + i);
    await press("Opening " + i);
  }
  await press("Put away");
  await take("Pink Tower");
  for (let i = 10; i >= 1; i--) {
    const cube = page.locator('[data-anchor="' + i + '"]');
    if (info.project.use.hasTouch) {
      await cube.tap();
      await page.locator(".place").tap();
    } else {
      await cube.click();
      await page.locator(".place").click();
    }
    await expect(cube).toBeHidden();
  }
  await press("Put away");
  await page.getByRole("link", { name: "Exit to the main app" }).click();
  await expect(page.locator("#age-group")).toHaveValue("3-6y");
  expect(errors).toEqual([]);
});
