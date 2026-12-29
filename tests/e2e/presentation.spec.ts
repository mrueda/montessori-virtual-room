import { expect, test } from "@playwright/test";
import { topics } from "../../src/content/en/assistant";
import { presentations } from "../../src/content/en/presentations";
import { stops } from "../../src/content/en/tours";

test("captions follow the visitor between tours and lessons, with a silent fallback", async ({
  page,
}, info) => {
  test.skip(info.project.name === "tablet", "Desktop and small screen checks");
  test.setTimeout(90_000);
  const dialog = page.getByRole("dialog");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const captions = button("Captions");
  const script = dialog.locator("#tour-script");
  await page.goto("walkthrough/?age=3-6y");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
  await button("Guided tours").click();
  await dialog
    .getByRole("button", { name: /How does Montessori teach math/ })
    .click();
  await expect(script).toHaveText(stops.rods.caption);
  await expect(captions).toHaveAttribute("aria-pressed", "true");
  await captions.click();
  await expect(script).toBeHidden();
  await expect(dialog.getByRole("heading")).toHaveText(stops.rods.title);
  await expect(dialog.locator(".tour-actions")).toBeInViewport({ ratio: 0.99 });
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await button("Pause narration").click();
  await expect(script).toBeVisible();
  await expect(captions).toBeDisabled();
  await button("Play narration").click();
  await expect(script).toBeHidden();
  await page.route("**/audio/tours/pairs.mp3", (route) =>
    route.fulfill({ status: 404 }),
  );
  await button("Next stop").click();
  await expect(dialog.getByRole("status")).toContainText("Audio unavailable");
  await expect(script).toBeVisible();
  await expect(script).toHaveText(stops.pairs.caption);

  // Reload to confirm the saved choice survives an audio failure and a new visit.
  await page.goto("walkthrough/?age=3-6y");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
  await button("Guided tours").click();
  await button("Cylinder Blocks").click();
  const caption = dialog.locator("#presentation-caption");
  await expect(captions).toHaveAttribute("aria-pressed", "false", {
    timeout: 30_000,
  });
  await expect(caption).toBeHidden();
  await expect(button("Watch Aisha")).toBeInViewport();
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await button("Mute narration").click();
  await expect(caption).toBeVisible();
  await expect(captions).toBeDisabled();
  await button("Listen to narration").click();
  await expect(caption).toBeHidden();
  await captions.click();
  await expect(caption).toBeVisible();
  await button("Watch Aisha").click();
  await expect(caption).toHaveText(
    presentations["cylinder-blocks"].steps[1].caption,
  );
});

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
  await dialog.getByText("Questions for Clara", { exact: true }).click();
  await expect(dialog.getByRole("textbox")).toHaveCount(0);
  const questions = dialog.locator(".ask-options").getByRole("button");
  await expect(questions).toHaveCount(5);
  await button(topics.math.title).click();
  await expect(dialog.getByRole("status")).toContainText(topics.math.answer);
  await expect(button(topics.math.action)).toBeVisible();
  await button(topics.intro.title).click();
  await expect(dialog.getByRole("status")).toContainText(topics.intro.answer);
  await expect(button(topics.math.action)).toHaveCount(0);
  expect(recordings).toEqual([]);
  await dialog.getByLabel("Play narration").check();
  await button("Play answer").click();
  await expect(button("Pause answer")).toBeVisible();
  await expect
    .poll(() => recordings.some((url) => url.endsWith("ask-intro.mp3")))
    .toBe(true);
  await button("Pause answer").click();
  await expect(button("Play answer")).toBeVisible();
  await dialog.getByLabel("Play narration").uncheck();
  await button(topics.intro.action).click();
  await expect(dialog).toContainText(steps[0].caption, { timeout: 30_000 });
  await button("Watch Aisha").click();
  await expect(dialog).toContainText(steps[1].caption);
  expect(recordings.every((url) => url.endsWith("ask-intro.mp3"))).toBe(true);
  await button("Listen to narration").click();
  const audio = dialog.locator("audio");
  // Enabling narration mid-lesson first seeks to the hands. A nonzero
  // currentTime alone can just be a pending seek, before the MP3 loads.
  await expect
    .poll(() =>
      audio.evaluate((track: HTMLAudioElement) =>
        !track.paused && !track.seeking && track.played.length
          ? track.currentSrc
          : "",
      ),
    )
    .toContain(steps[1].audio);
  expect(recordings.some((url) => url.endsWith(steps[1].audio))).toBe(true);
  await button("Mute narration").click();
  await expect(audio).toHaveJSProperty("paused", true);

  // Visitors can still scrub without playing the voice or moving the hand.
  const movement = dialog.getByRole("slider", { name: "Lesson movement" });
  await expect(movement).not.toHaveValue("0");
  await movement.press("End");
  await expect(button("Replay demonstration")).toBeVisible();
  await movement.press("Home");
  await expect(button("Play demonstration")).toBeVisible();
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
  await expect(movement).not.toHaveValue("0");
  if (touch) {
    await movement.tap();
    await expect(movement).not.toHaveValue("0");
    await expect(
      dialog.getByRole("button", { name: "Play demonstration" }),
    ).toBeVisible();
    await press("Close presentation");
  } else {
    await movement.press("End");
    await press("Next");
    await expect(dialog).toContainText(steps[2].caption);
    await expect(movement).not.toHaveValue("0");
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

test("Pink Tower playback follows the voice through pause, seeking and replay", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "Voice and timeline synchronization",
  );
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 930, height: 708 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const dialog = page.locator("dialog.presentation");
  const press = (name: string) =>
    dialog.getByRole("button", { name, exact: true }).click();
  const movement = dialog.getByRole("slider");
  const clip = dialog.locator("audio");
  const seconds = () =>
    clip.evaluate((track: HTMLAudioElement) => track.currentTime);
  await page.goto("?age=3-6y&demo=pink-tower");
  await press("Watch Aisha");
  await expect.poll(seconds).toBeGreaterThan(0.35);
  await press("Pause demonstration");
  await expect(clip).toHaveJSProperty("paused", true);
  const pause = await seconds();
  expect(Math.abs(Number(await movement.inputValue()) - pause)).toBeLessThan(
    0.06,
  );
  await press("Play demonstration");
  await expect.poll(seconds).toBeGreaterThan(pause + 0.1);
  await movement.press("Home");
  await expect(clip).toHaveJSProperty("paused", true);
  await expect.poll(seconds).toBe(0);
  await movement.press("End");
  await press("Replay demonstration");
  await expect(clip).toHaveJSProperty("paused", false);
  await expect.poll(seconds).toBeGreaterThan(0.05);
  await expect(movement).not.toHaveValue("0");
  await press("Next");
  await expect(clip).toHaveAttribute("src", /tower-second\.mp3$/);
  await expect.poll(seconds).toBeGreaterThan(0.15);
  await expect(movement).not.toHaveValue("0");
  await press("Close presentation");
  await expect(dialog).toHaveCount(0);
});
