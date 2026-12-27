import { test, expect } from "@playwright/test";

test("rain harvest continues between the classroom model and the real-size garden", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const touch = info.project.use.hasTouch;
  const press = async (name: string) => {
    const target = page.getByRole("button", { name, exact: true });
    if (touch) await target.tap();
    else await target.click();
  };
  await page.goto("walkthrough/?age=12-18y");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30000 });
  await press("Projects");
  await press("Rain harvest · 3D");
  await press("Connect barrel");
  await press("Run shower");
  await press("Water bed A");
  await press("Continue in the schoolyard");
  const outdoors = page.getByRole("region", {
    name: "Rain harvest in the schoolyard",
  });
  const status = outdoors.getByRole("status");
  await expect(status).toContainText("70 L left", { timeout: 30000 });
  await page.keyboard.press("Escape");
  await expect(outdoors).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Rain harvest", exact: true }),
  ).toBeFocused();
  await press("Rain harvest");
  await expect(status).toContainText("70 L left");
  // Hit the raised beds themselves before using the equivalent controls.
  const { width, height } = page.viewportSize()!;
  const point = { x: width / 2 - height * 0.14, y: height * 0.515 };
  await page.locator("canvas")[touch ? "tap" : "click"]({ position: point });
  await expect(status).toContainText("20/30 L");
  await press("Water bed A · 3 m²");
  for (let i = 0; i < 5; i++) await press("Water bed B · 5 m²");
  await expect(status).toContainText("80 L collected");
  await press("Return to rain harvest in the adolescent classroom");
  const desk = page.locator(".workspace .message");
  await expect(desk).toContainText("80 L collected", { timeout: 30000 });
  await press("Start again");
  await expect(desk).toContainText("Capacity 60 L");
  expect(errors).toEqual([]);
});
