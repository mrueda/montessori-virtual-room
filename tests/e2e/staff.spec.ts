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
  for (const [query, id, caption] of [
    ["place=entrance", "guide", welcome],
    ["age=12-18y", "olivia", staff.olivia.invitation],
  ]) {
    await page.goto("walkthrough/?" + query);
    await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30000 });
    await expect(clip).not.toHaveAttribute("src", /.+/);
    if (id === "guide")
      await page.locator('[data-anchor="guide"]').click({ timeout: 15000 });
    else {
      await button("Projects").click();
      await button("1. Study connected with the land").click();
      await button("Listen").click();
    }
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
  const models: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/guide/guide.glb")) models.push(r.url());
  });
  await page.goto("walkthrough/?place=yard");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30000 });
  await expect(page.locator('[data-anchor="olivia"]')).toHaveCount(0);
  await expect(button("Rain harvest")).toBeVisible();
  expect(models).toEqual([]);
});

test("the adolescent guide introduces the farm shop beside Olivia", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "phone",
    "Check both people on a narrow screen",
  );
  test.setTimeout(80000);
  const luca = page.getByRole("button", {
    name: "Meet Luca, adolescent guide",
  });
  const olivia = page.getByRole("button", {
    name: /Watch Inside a plant cell with Olivia/i,
  });
  const voice = page.locator('audio[data-voice="greeting"]');
  await page.goto("walkthrough/?age=12-18y");
  await expect(luca).toBeInViewport({ ratio: 0.99, timeout: 30000 });
  await expect(olivia).toBeInViewport({ ratio: 0.99, timeout: 20000 });
  await luca.tap();
  await expect(page.getByRole("dialog")).toContainText(staff.luca.invitation);
  await expect(voice).toHaveAttribute("src", /\/luca\.mp3$/);
  await expect
    .poll(() => voice.evaluate((a: HTMLAudioElement) => a.currentTime))
    .toBeGreaterThan(0.05);
  await page.getByRole("button", { name: staff.luca.action }).tap();
  await expect(voice).toHaveJSProperty("paused", true);
  await expect(luca).toBeHidden();
  await expect(olivia).toBeHidden();
  await expect(page.locator(".workspace .message")).toContainText(
    "Order 500 g",
  );
  await page.getByRole("button", { name: "Show me" }).tap();
  await expect(page.locator(".workspace .demonstrator")).toContainText("Luca");
  await page.getByRole("button", { name: "Return to my work" }).tap();
  await page.keyboard.press("Escape");
  await expect(luca).toBeVisible();
  await expect(olivia).toBeVisible();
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
