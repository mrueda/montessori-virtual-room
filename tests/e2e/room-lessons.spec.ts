import { expect, test } from "@playwright/test";
import { presentations, roomLessons } from "../../src/content/en/presentations";

const firstAction = {
  "shape-puzzle": "Lift circle",
  "pink-tower": "Pick up cube 10 of 10",
  "world-puzzle-map": "Lift South America",
  "fraction-insets": "Choose 1/4",
  "cell-model": "Inspect Nucleus",
};

for (const [age, id] of Object.entries(roomLessons)) {
  const { title, presenter, steps } = presentations[id];
  test(`${age} · watch ${presenter} present ${title} and stay in the same room`, async ({
    page,
  }, info) => {
    test.skip(
      (info.project.name === "phone" && id !== "cell-model") ||
        (info.project.name === "tablet" && id !== "nido"),
      "One representative lesson per touch device",
    );
    test.setTimeout(90_000);
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const press = async (name: string) => {
      if (info.project.use.hasTouch) await button(name).tap();
      else await button(name).click();
    };
    const dialog = page.locator("dialog.presentation");
    const audio = dialog.locator("audio");
    const movement = dialog.getByRole("slider", { name: "Lesson movement" });
    const checkStep = async (index: number) => {
      await expect(dialog).toHaveAccessibleName(steps[index].title, {
        timeout: 30_000,
      });
      await expect(dialog.locator("#presentation-caption")).toHaveText(
        steps[index].caption,
      );
    };
    await page.goto("walkthrough/?age=" + age);
    await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
    await expect(page.getByLabel("Change classroom")).toHaveValue(age);
    await press("Watch a lesson");
    await checkStep(0);
    await press("Watch " + presenter);
    await checkStep(1);
    // “Watch” is an explicit choice to see the hands, also with reduced
    // motion. A speaking guide with a stationary slider was a regression.
    if (await button("Listen to narration").isVisible())
      await press("Listen to narration");
    await expect
      .poll(() =>
        audio.evaluate((track: HTMLAudioElement) =>
          !track.paused && track.currentTime > 0.1 ? track.currentSrc : "",
        ),
      )
      .toContain(steps[1].audio);
    await expect(movement).not.toHaveValue("0");
    await press("Pause demonstration");
    await expect(audio).toHaveJSProperty("paused", true);
    const position = await audio.evaluate(
      (clip: HTMLAudioElement) => clip.currentTime,
    );
    expect(
      Math.abs(Number(await movement.inputValue()) - position),
    ).toBeLessThan(0.06);
    await press("Mute narration");
    await expect(audio).toHaveJSProperty("paused", true);
    await movement.press("End");
    await expect(button("Replay demonstration")).toBeVisible();
    await press("Next");
    await checkStep(2);
    await expect(movement).not.toHaveValue("0");
    await expect(audio).toHaveJSProperty("paused", true);
    await movement.press("End");
    await expect(button("Replay demonstration")).toBeVisible();
    await press(
      ["nido", "shape-puzzle", "pink-tower"].includes(id)
        ? "At home"
        : "Reflect",
    );
    await checkStep(3);
    await expect(audio).toHaveJSProperty("paused", true);
    await expect(button("Listen to narration")).toBeVisible();
    await press(id === "nido" ? "Finish" : "Try it");
    await expect(dialog).toHaveCount(0);
    if (id !== "nido") {
      await expect(button(firstAction[id])).toBeVisible();
      await press("Return to the room");
    }
    await expect(page.getByLabel("Change classroom")).toHaveValue(age);
  });
}
