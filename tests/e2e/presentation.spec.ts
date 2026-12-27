import { expect, test } from "@playwright/test";
import { topics } from "../../src/content/en/assistant";
import { presentations } from "../../src/content/en/presentations";

test("ask a parent question, watch the cylinder presentation and try the material", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "Keyboard and narration checks");
  test.setTimeout(90_000);
  const { steps } = presentations["cylinder-blocks"];
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const dialog = page.getByRole("dialog");
  const recordings: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/audio/presentations/"))
      recordings.push(request.url());
  });
  await page.goto("walkthrough/?age=3-6y");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
  await button("Guided tours").click();
  await dialog.getByLabel("Play narration").uncheck();
  await dialog.getByText("Ask the assistant", { exact: true }).click();
  const input = dialog.getByRole("textbox", { name: "Your question" });
  await input.fill("How do children count?");
  await input.press("Enter");
  await expect(dialog.getByRole("status")).toContainText(topics.math.answer);
  // An unmatched question should lead to the introduction, never a made-up answer.
  await input.fill("Why is the sky blue?");
  await button("Ask").click();
  await expect(dialog.getByRole("status")).toContainText(topics.intro.answer);
  await button(topics.intro.action).click();
  await expect(dialog).toContainText(steps[0].caption, { timeout: 30_000 });
  await button("Watch Aisha").click();
  await expect(dialog).toContainText(steps[1].caption);
  expect(recordings).toEqual([]);
  await button("Listen to narration").click();
  const audio = dialog.locator("audio");
  await expect
    .poll(() => audio.evaluate((track: HTMLAudioElement) => track.currentTime))
    .toBeGreaterThan(0.1);
  expect(recordings.some((url) => url.endsWith(steps[1].audio))).toBe(true);
  await button("Mute narration").click();
  await expect(audio).toHaveJSProperty("paused", true);

  // Reduced motion leaves the lesson still until the visitor chooses a position.
  const movement = dialog.getByRole("slider", { name: "Lesson movement" });
  await expect(movement).toHaveValue("0");
  await movement.press("End");
  await expect(button("Replay movement")).toBeVisible();
  await movement.press("Home");
  await expect(button("Play movement")).toBeVisible();
  await button("Next").click();
  await expect(dialog).toContainText(steps[2].caption);
  await movement.press("End");
  await button("At home").click();
  await expect(dialog).toContainText(steps[3].caption);
  await expect(audio).toHaveJSProperty("paused", true);
  await button("Try it").click();
  await expect(dialog).toHaveCount(0);
  await expect(button("Lift cylinder 1")).toBeVisible();
});

test("seek the Color Tablets lesson and return to the classroom", async ({
  page,
}, info) => {
  test.setTimeout(80_000);
  const { steps } = presentations["color-tablets"];
  const touch = info.project.use.hasTouch;
  const press = async (name: string) => {
    const target = page.getByRole("button", { name, exact: true });
    if (touch) await target.tap();
    else await target.click();
  };
  await page.goto(touch ? "." : "walkthrough/?age=3-6y");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
  await press("Guided tours");
  await page.getByLabel("Play narration").uncheck();
  await press("Color Tablets");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(steps[0].caption, { timeout: 40_000 });
  await press("Watch Aisha");
  await expect(dialog).toContainText(steps[1].caption);
  const movement = dialog.getByRole("slider", { name: "Lesson movement" });
  await expect(movement).toHaveValue("0");
  if (touch) {
    await movement.tap();
    await expect(movement).not.toHaveValue("0");
    await press("Close presentation");
  } else {
    await movement.press("End");
    await press("Next");
    await expect(dialog).toContainText(steps[2].caption);
    await expect(movement).toHaveValue("0");
    await movement.press("End");
    await press("At home");
    await expect(dialog).toContainText(steps[3].caption);
    await press("Try it");
    await press("Choose red tablet 1");
    await press("Choose red tablet 2");
    await press("Return to the room");
  }
  await expect(dialog).toHaveCount(0);
  await expect(page.getByLabel("Change classroom")).toHaveValue("3-6y");
});
