import { expect, test } from "@playwright/test";
import { stops, tours, tourStop } from "../../src/content/en/tours";
import { presentations, roomLessons } from "../../src/content/en/presentations";
import { isAgeGroup } from "../../src/domain/material";

test(
  "follow Olivia from the front door through the six rooms to the garden",
  { tag: "@school-tour" },
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop");
    // Software rendering on a hosted runner can take eight minutes for the full walk.
    test.setTimeout(12 * 60_000);
    await page.setViewportSize({ width: 930, height: 708 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(".");
    await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
    const entrance = page.getByRole("group", { name: "School entrance" });
    await entrance.getByRole("button", { name: "Virtual tour" }).click();
    const panel = page.locator("dialog.tour-stop");
    const places = [
      "hallway",
      "0-18m",
      "18m-3y",
      "3-6y",
      "6-9y",
      "9-12y",
      "12-18y",
      "yard",
    ];
    const audio = panel.locator("audio");
    for (const [i, id] of tours[0].route.entries()) {
      await expect(panel.getByRole("heading")).toHaveText(stops[id].title);
      const skip = panel.getByRole("button", { name: "Skip walk" });
      if (i === 0) {
        await expect(skip).toBeVisible();
        const audio = panel.getByRole("button", { name: "Footsteps" });
        await expect(audio).toHaveAttribute("aria-pressed", "true");
        await audio.click();
        await expect(audio).toHaveAttribute("aria-pressed", "false");
      }
      if (i === 1) {
        const audio = panel.getByRole("button", { name: "Footsteps" });
        await expect(audio).toHaveAttribute("aria-pressed", "false");
        await audio.click();
        await expect(audio).toHaveAttribute("aria-pressed", "true");
      }
      if (i === 2) await skip.click();
      await expect(panel.locator("#tour-script")).toBeVisible({
        timeout: 110_000,
      });
      await expect(page.getByLabel("Change classroom")).toHaveValue(places[i]);
      const age = places[i];
      if (isAgeGroup(age)) {
        const { presenter } = presentations[roomLessons[age]];
        await expect(panel.locator("#tour-script")).toContainText(
          tourStop(id).reply!.caption,
        );
        await expect(
          panel.getByRole("button", { name: "Watch " + presenter }),
        ).toBeEnabled();
      }
      await expect
        .poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime))
        .toBeGreaterThan(0.05);
      await expect(audio).toHaveAttribute(
        "src",
        new RegExp("/audio/tours/" + id + "\\.mp3$"),
      );
      await page.screenshot({
        path: info.outputPath("tour-" + id + ".jpg"),
        quality: 80,
      });
      await panel
        .getByRole("button", {
          name: i === places.length - 1 ? "Finish" : "Next stop",
        })
        .click();
    }
    await expect(panel).toHaveCount(0);
    expect(errors).toEqual([]);
  },
);

test("turning off walks and narration goes straight to the explanation on touch", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone");
  test.setTimeout(150_000);
  await page.goto(".");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
  await page.getByRole("button", { name: "Meet the assistant" }).tap();
  const panel = page.getByRole("dialog");
  await expect(panel.getByLabel("Show walks between stops")).toBeChecked();
  await panel.getByLabel("Show walks between stops").uncheck();
  await panel.getByLabel("Play narration").uncheck();
  await panel.getByRole("button", { name: /Virtual tour/ }).tap();
  await expect(panel.locator("#tour-script")).toBeVisible({ timeout: 30_000 });
  await expect(panel.locator("audio")).not.toHaveAttribute("src", /.+/);
  await expect(
    panel.getByRole("button", { name: "Next stop" }),
  ).toBeInViewport();
  const tap = (name: string) =>
    panel.getByRole("button", { name, exact: true }).tap();
  await tap("Next stop");
  await expect(panel.getByRole("button", { name: "Watch Sofia" })).toBeEnabled({
    timeout: 30_000,
  });
  await tap("Watch Sofia");
  await expect(panel).toHaveAccessibleName(presentations.nido.steps[1].title, {
    timeout: 30_000,
  });
  await expect(panel.locator("audio")).not.toHaveAttribute("src", /.+/);
  await page.keyboard.press("Escape");
  await expect(panel.getByRole("heading")).toHaveText(stops.nido.title);
  await tap("Next stop");
  await expect(panel.getByRole("button", { name: "Watch Mia" })).toBeEnabled({
    timeout: 30_000,
  });
  await tap("Watch Mia");
  await expect(panel).toHaveAccessibleName(
    presentations["shape-puzzle"].steps[1].title,
    { timeout: 30_000 },
  );
  await tap("Next");
  await tap("At home");
  await tap("Try it");
  await expect(page.getByRole("button", { name: "Lift circle" })).toBeVisible();
  await page.getByRole("button", { name: "Back to tour" }).tap();
  await expect(panel.getByRole("heading")).toHaveText(stops.shapes.title);
  await expect(panel.locator("audio")).toHaveJSProperty("paused", true);
  await tap("End tour");
  await expect(page.getByLabel("Change classroom")).toHaveValue("18m-3y");
});
