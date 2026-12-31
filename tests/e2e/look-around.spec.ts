import { test, expect } from "@playwright/test";
test("turn in place, swipe over a marker and tap to inspect", async ({
  page,
}, info) => {
  test.setTimeout(75000);
  await page.goto("walkthrough/?age=3-6y");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30000 });
  const tower = page.getByRole("button", { name: "Explore Pink Tower" });
  const center = async () => {
    const box = await tower.boundingBox();
    return box
      ? { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      : { x: -1, y: -1 };
  };
  const start = await center();
  expect(start.x).toBeGreaterThan(0);
  const reset = async () => {
    await page.getByRole("button", { name: "Recenter view" }).click();
    await expect
      .poll(async () => Math.abs((await center()).x - start.x))
      .toBeLessThan(2);
  };
  const cylinder = page.getByRole("button", {
    name: "Explore Cylinder Blocks",
  });
  const shelfX = async () => (await cylinder.boundingBox())!.x;
  const before = await shelfX();
  await page.getByRole("button", { name: "Walk forward" }).click();
  await expect.poll(shelfX).toBeLessThan(before - 4);
  await page.getByRole("button", { name: "Walk backward" }).click();
  await expect.poll(shelfX).toBeGreaterThan(before - 3);
  await reset();
  await page.getByRole("button", { name: "Turn right" }).click();
  await expect(tower).toBeHidden();
  await reset();
  const { x, y } = start;
  if (info.project.use.hasTouch) {
    const session = await page.context().newCDPSession(page);
    for (const [type, dx] of [
      ["touchStart", 0],
      ["touchMove", 35],
      ["touchMove", 65],
      ["touchEnd", 65],
    ] as const) {
      await session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: x + dx, y }],
      });
    }
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 65, y, { steps: 5 });
    await page.mouse.up();
  }
  await expect.poll(async () => (await center()).x).toBeGreaterThan(x + 30);
  await expect(page.locator(".inspector")).toHaveCount(0);
  await reset();
  await page.mouse.move(x, y + 100);
  // Keep the marker in view even on narrow screens and low-DPI renderers.
  const scale = await page.evaluate(() => window.devicePixelRatio);
  await page.mouse.wheel(25 * scale, 20 * scale);
  await expect.poll(async () => (await center()).x).toBeLessThan(x - 30);
  await expect.poll(async () => (await center()).y).toBeLessThan(y - 15);
  await reset();
  if (info.project.use.hasTouch) await tower.tap();
  else await tower.click();
  await expect(
    page.getByRole("button", { name: "Go to the mat" }),
  ).toBeVisible();
});

test("keyboard turns and walks on short presses and held keys", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "Keyboard navigation");
  await page.goto("walkthrough/?age=3-6y");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30000 });
  const tower = page.getByRole("button", { name: "Explore Pink Tower" });
  const left = async () => (await tower.boundingBox())?.x ?? -1;
  const x = await left();
  await page.getByRole("button", { name: "Recenter view" }).click();
  // Down and up in the same frame can occur on a slow GPU.
  await page.evaluate(() => {
    for (const type of ["keydown", "keyup"])
      window.dispatchEvent(
        new KeyboardEvent(type, { key: "ArrowRight", code: "ArrowRight" }),
      );
  });
  await expect.poll(left, { timeout: 2000 }).toBeLessThan(x - 30);
  // Let exactly one render frame run before the opposite key is released.
  // Both short presses should turn through the same angle.
  await page.evaluate(async () => {
    const key = { key: "ArrowLeft", code: "ArrowLeft" };
    window.dispatchEvent(new KeyboardEvent("keydown", key));
    await new Promise(requestAnimationFrame);
    window.dispatchEvent(new KeyboardEvent("keyup", key));
  });
  await expect.poll(left).toBeCloseTo(x, 1);
  await page.keyboard.press("ArrowRight");
  await expect.poll(left).toBeLessThan(x - 30);
  await page.keyboard.press("ArrowLeft");
  await expect.poll(left).toBeGreaterThan(x - 20);
  await page.getByRole("button", { name: "Recenter view" }).click();
  const shelf = page.getByRole("button", { name: "Explore Cylinder Blocks" });
  const shelfX = async () => (await shelf.boundingBox())!.x;
  const start = await shelfX();
  await page.keyboard.press("ArrowUp");
  await expect.poll(shelfX).toBeLessThan(start - 2);
  await page.keyboard.press("ArrowDown");
  await expect.poll(shelfX).toBeGreaterThan(start - 2);
  await page.keyboard.down("ArrowRight");
  await expect(tower).toBeHidden();
  await page.keyboard.up("ArrowRight");
  await page.getByRole("button", { name: "Recenter view" }).click();
  await tower.click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("ArrowLeft");
  await expect.poll(left).toBeGreaterThan(x + 30);
});

test("keyboard release stops movement even when a control consumes keyup", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "Keyboard navigation");
  await page.goto("walkthrough/?age=3-6y");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30000 });
  const shelf = page.getByRole("button", { name: "Explore Cylinder Blocks" });
  const shelfX = async () => (await shelf.boundingBox())!.x;
  for (const [forward, backward] of [
    ["w", "s"],
    ["ArrowUp", "ArrowDown"],
  ]) {
    const start = await shelfX();
    await page.keyboard.down(forward);
    await expect.poll(shelfX).toBeLessThan(start - 2);
    await page.evaluate(() => {
      document.addEventListener("keyup", (e) => e.stopPropagation(), {
        once: true,
      });
    });
    await page.keyboard.up(forward);
    const stopped = await shelfX();
    await page.keyboard.down(backward);
    await expect.poll(shelfX).toBeGreaterThan(stopped + 2);
    await page.keyboard.up(backward);
    const end = await shelfX();
    await page.evaluate(
      () =>
        new Promise<void>((done) => {
          let frames = 6;
          const frame = () =>
            --frames ? requestAnimationFrame(frame) : done();
          requestAnimationFrame(frame);
        }),
    );
    expect(await shelfX()).toBeCloseTo(end, 1);
  }
});
