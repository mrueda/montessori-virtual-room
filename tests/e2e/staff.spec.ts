import { expect, test } from "@playwright/test";
import { staff, welcome } from "../../src/content/en/assistant";

test("staff invitations have a caption and stop when dismissed", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "The entrance is also covered by touch tests",
  );
  test.setTimeout(120000);
  const clip = page.locator('audio[data-voice="greeting"]');
  const dialog = page.locator("dialog[open]");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  for (const [place, id, caption] of [
    ["entrance", "guide", welcome],
    ["yard", "clara", staff.clara.invitation],
  ]) {
    await page.goto("walkthrough/?place=" + place);
    await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30000 });
    await expect(clip).not.toHaveAttribute("src", /.+/);
    await page.locator('[data-anchor="' + id + '"]').click({ timeout: 15000 });
    await expect(dialog).toContainText(caption);
    await expect(clip).toHaveAttribute(
      "src",
      new RegExp("/" + (id === "guide" ? "welcome" : id) + "\\.mp3$"),
    );
    await expect
      .poll(() => clip.evaluate((a: HTMLAudioElement) => a.currentTime))
      .toBeGreaterThan(0.05);
    await button("Pause voice").click();
    await expect(clip).toHaveJSProperty("paused", true);
    await button("Listen").click();
    await expect(clip).toHaveJSProperty("paused", false);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(clip).toHaveJSProperty("paused", true);
  }
  await page.goto("walkthrough/?place=hallway");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30000 });
  await expect(page.locator('[data-anchor="ella"]')).toHaveCount(0);
});

test("the classroom assistant walks, stays selectable, and opens a lesson", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "One motion-enabled profile");
  test.setTimeout(80000);
  await page.setViewportSize({ width: 900, height: 660 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("walkthrough/?age=3-6y");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30000 });
  const marker = page.locator('[data-anchor="class-guide"]');
  await expect(marker).toBeVisible({ timeout: 20000 });
  const start = (await marker.boundingBox())!.x;
  await expect
    .poll(async () => ((await marker.boundingBox())?.x ?? start) - start, {
      timeout: 26000,
    })
    .toBeGreaterThan(20);
  await marker.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("dialog.presentation")).toContainText(
    "Ten cubes on a mat",
    { timeout: 20000 },
  );
});
