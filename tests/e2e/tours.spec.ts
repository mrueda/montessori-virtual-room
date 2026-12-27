import { expect, test } from "@playwright/test";

test("follow a guided visit with a transcript, then try the material", async ({
  page,
}, info) => {
  test.setTimeout(110_000);
  const errors: string[] = [];
  const files: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (request.url().includes("/audio/tours/")) files.push(request.url());
  });
  const press = async (name: string | RegExp) => {
    const target = page.getByRole("button", {
      name,
      exact: typeof name === "string",
    });
    if (info.project.use.hasTouch) await target.tap();
    else await target.click();
  };
  await page.goto("walkthrough/?age=3-6y");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
  const initialEntries = await page.evaluate(() => history.length);
  await press("Guided tours");
  await expect(
    page.getByRole("dialog", { name: "Guided tours" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Guided tours" }),
  ).toBeFocused();
  await press("Guided tours");
  expect(files).toEqual([]);
  await page.getByLabel("Play narration").uncheck();
  await press(/When should I help/);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("these bowls");
  await press("Next stop");
  await expect(dialog).toContainText("compare the other cylinders");
  await press("Previous stop");
  await expect(dialog).toContainText("these bowls");
  expect(files).toEqual([]);
  if (info.project.name === "desktop") {
    // A missing file must leave the transcript and retry control usable.
    await page.route(
      "**/audio/tours/transfer.mp3",
      (route) => route.fulfill({ status: 404 }),
      { times: 1 },
    );
    await press("Play narration");
    await expect(dialog.getByRole("status")).toContainText("Audio unavailable");
    await expect(dialog).toContainText("these bowls");
  }
  await press("Play narration");
  const track = dialog.locator("audio");
  await expect
    .poll(() => track.evaluate((a: HTMLAudioElement) => a.currentTime))
    .toBeGreaterThan(0.1);
  await press("Pause narration");
  await expect(track).toHaveJSProperty("paused", true);
  await press("Next stop");
  await press("Next stop");
  await expect(dialog).toContainText("small cloth");
  await expect(track).toHaveJSProperty("paused", true);
  await press("Try pouring");
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Take to table" }),
  ).toBeVisible();
  // Stepping through different rooms should leave just one tour in history.
  expect(await page.evaluate(() => history.length)).toBe(initialEntries + 1);
  await page.goBack();
  await expect(page).toHaveURL(/walkthrough\/\?age=3-6y$/);
  await expect(
    page.getByRole("button", { name: "Guided tours" }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});
