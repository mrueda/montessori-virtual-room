import { test, expect } from "@playwright/test";
test("compare two soil samples and switch to the lightweight classroom", async ({
  page,
}) => {
  test.setTimeout(80000);
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("walkthrough/?age=12-18y");
  await click("Open science lab");
  for (const marks of [
    [30, 45, 50],
    [15, 35, 50],
  ]) {
    await click("Seal and shake");
    await click("Observe at 1 minute");
    await click("Mark and advance to 2 hours");
    await expect(page.locator(".soil [role=status]")).toContainText("below");
    for (const [index, mark] of marks.entries()) {
      const slider = page.getByRole("slider", { name: "Sediment height" });
      await slider.press("Home");
      for (let i = 0; i < mark / 5; i++) await slider.press("ArrowRight");
      await click(
        [
          "Mark and advance to 2 hours",
          "Mark and advance to 48 hours",
          "Record results",
        ][index],
      );
    }
    if (marks[0] === 30) await click("Test the other bed");
  }
  await expect(page.locator(".soil table")).toContainText("30 mm · 60%");
  await expect(page.locator(".soil table")).toContainText("20 mm · 40%");
  await click("Close science lab");
  await page.getByLabel("Lightweight 2D").click();
  await expect(page.locator("#age-group")).toHaveValue("12-18y");
  await page.reload();
  await expect(page.locator(".environment-guide")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await click("Start soil study");
  await click("Close science lab");
  await page.locator("#age-group").selectOption("6-9y");
  await expect(page.locator(".material-card")).toHaveCount(6);
  await page.getByRole("link", { name: "Back to 3D" }).click();
  await expect(page.getByLabel("Change classroom")).toHaveValue("6-9y");
  await page.getByLabel("Change classroom").selectOption("0-18m");
  await expect(page.locator(".guide-marker:visible").first()).toBeVisible();
  await click("Room guide");
  await click("1. Freedom of movement");
  await expect(page.getByRole("dialog")).toContainText("uncluttered floor");
});
test("home remembers 2D and keeps guide and activity links accessible", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "One desktop visit covers stored preferences",
  );
  await page.goto(".");
  await expect(page.getByLabel("Change classroom")).toHaveValue("entrance", {
    timeout: 30_000,
  });
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
  await page.getByRole("link", { name: "Lightweight 2D" }).click();
  await expect(page.locator(".material-card")).toHaveCount(14, {
    timeout: 30_000,
  });
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.goto(".");
  await expect(page.locator(".material-card")).toHaveCount(14);
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByRole("link", { name: "Back to 3D" }).click();
  await page.getByRole("link", { name: "Parent guide" }).click();
  await expect(page.locator(".parent-guide")).toBeVisible();
  await page.goto("#/activity/pink-tower?age=3-6y");
  await expect(page.locator(".activity-page")).toBeVisible();
  await expect(page).toHaveURL(/#\/activity\/pink-tower\?age=3-6y$/);
  await page.goBack();
  await expect(page.locator(".parent-guide")).toBeVisible();
  await page.goForward();
  await expect(page.locator(".cube-choice")).toHaveCount(10);
});
test("home falls back to the material shelf without WebGL", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop");
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      name: string,
      ...options: unknown[]
    ) {
      if (name.includes("webgl")) return null;
      return Reflect.apply(original, this, [name, ...options]);
    } as typeof original;
  });
  await page.goto(".");
  await expect(page.locator(".material-card")).toHaveCount(14);
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.goto("walkthrough/?age=3-6y&activity=pink-tower");
  await expect(page.locator(".cube-choice")).toHaveCount(10);
  await expect(page.locator("canvas")).toHaveCount(0);
});
test("garden birds are optional and pause during narration", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "Audio playback check");
  const requests: string[] = [];
  page.on("request", (req) => {
    if (req.url().endsWith("garden.mp3")) requests.push(req.url());
  });
  await page.goto("walkthrough/?age=3-6y");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(page.locator("#opening")).toHaveCount(0);
  expect(requests).toEqual([]);
  const track = page.locator("audio[loop]");
  await button("Garden birds").click();
  await expect
    .poll(() => track.evaluate((a: HTMLAudioElement) => a.currentTime))
    .toBeGreaterThan(0.1);
  await expect(button("Room sounds")).toHaveAttribute("aria-pressed", "true");
  await button("Explore Pink Tower").click();
  await button("Listen").click();
  await expect(track).toHaveJSProperty("paused", true);
  await button("Pause").click();
  await expect(track).toHaveJSProperty("paused", false);
  await button("Garden birds").click();
  await expect(track).toHaveJSProperty("paused", true);
});
