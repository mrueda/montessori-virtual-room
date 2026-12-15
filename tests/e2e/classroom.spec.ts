import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

async function openActivity(page: Page, id: string, age = "3-6y") {
  await page.goto(`#/activity/${id}?age=${age}`);
  await expect(page.locator(".activity-page")).toBeVisible();
}

async function center(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("The interactive material is not visible");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test("all twenty public materials are available across six environments", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "Catalogue coverage only needs one viewport",
  );
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("response", (response) => {
    if (response.url().includes("/assets/") && response.status() >= 400)
      failures.push(response.url());
  });
  await page.goto("#/room/3-6y");
  await expect(
    page.getByRole("heading", { name: "The Children’s House" }),
  ).toBeVisible();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  const unique = new Set<string>();
  for (const [age, count] of [
    ["3-6y", 14],
    ["18m-3y", 4],
    ["6-9y", 6],
    ["9-12y", 3],
    ["0-18m", 0],
    ["12-18y", 0],
  ] as const) {
    await page.locator("#age-group").selectOption(age);
    await expect(page.locator(".material-card")).toHaveCount(count);
    for (const className of await page
      .locator(".material-card")
      .evaluateAll((els) => els.map((el) => el.className))) {
      unique.add(className.replace("material-card ", ""));
    }
  }
  expect(unique.size).toBe(20);
  for (const removed of ["sandpaper-letters", "line-design", "continent-globe"])
    expect(unique.has(removed)).toBe(false);
  expect(failures).toEqual([]);
});

test("material links, narration and parent guidance work under the deployment base", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "Link coverage only needs one viewport",
  );
  await page.goto("#/material/movable-alphabet?age=3-6y");
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Movable Alphabet", exact: true }),
  ).toBeVisible();
  const audio = page.waitForResponse((response) =>
    response.url().endsWith("movable-alphabet-introduction-v2.mp3"),
  );
  await page
    .getByRole("button", {
      name: "Listen to narrated introduction",
      exact: true,
    })
    .click();
  expect((await audio).ok()).toBeTruthy();
  await page.keyboard.press("Escape");
  await page.goto("#/parents");
  await expect(page.locator(".parent-guide")).toBeVisible();
  await expect(page.locator(".parent-guide").getByRole("link")).not.toHaveCount(
    0,
  );
  await page.screenshot({
    path: info.outputPath("parent-guide.png"),
    fullPage: true,
  });
});

test("keyboard focus, examples and adult notes preserve learner work", async ({
  page,
}) => {
  await openActivity(page, "pink-tower");
  await expect(
    page.getByRole("heading", { name: "Pink Tower", exact: true }),
  ).toBeFocused();
  await page
    .getByRole("button", { name: "Select cube 10, largest", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", {
      name: "Place selected cube on the mat. Keyboard placement centers the cube.",
      exact: true,
    })
    .focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".stack-cube")).toHaveCount(1);
  const activityURL = page.url();
  await page
    .getByRole("link", { name: "Skip to content", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  expect(page.url()).toBe(activityURL);
  await expect(page.locator(".stack-cube")).toHaveCount(1);
  await page.getByRole("button", { name: "Show me", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Next step", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next step", exact: true }).click();
  await page
    .getByRole("button", { name: "Return to my work", exact: true })
    .click();
  await expect(page.locator(".stack-cube")).toHaveCount(1);
  await page.getByRole("button", { name: /Parent.*educator notes/i }).click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: "Direct aim", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".stack-cube")).toHaveCount(1);
  if (test.info().project.name === "desktop") {
    await page.getByRole("button", { name: "3D", exact: true }).click();
    await expect(page.locator(".activity-stage canvas")).toBeVisible();
    await page.getByRole("button", { name: "2D", exact: true }).click();
    await expect(page.locator(".stack-cube")).toHaveCount(1);
  }
  await page.reload();
  await expect(page.locator(".stack-cube")).toHaveCount(1);
  await page.getByRole("button", { name: "Start again", exact: true }).click();
  await expect(page.locator(".stack-cube")).toHaveCount(0);
});

test("mouse and touch can carry material without changing its size", async ({
  page,
  context,
}, info) => {
  await openActivity(page, "pink-tower");
  const cube = page.getByRole("button", {
    name: "Select cube 10, largest",
    exact: true,
  });
  const mat = page.locator(".tower-mat");
  await cube.scrollIntoViewIfNeeded();
  const start = await center(cube);
  const target = await center(mat);
  const before = (await cube.locator(".pink-cube").boundingBox())!.width;
  if (info.project.name === "desktop") {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(target.x, target.y, { steps: 12 });
    await page.mouse.up();
  } else {
    const client = await context.newCDPSession(page);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [start],
    });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [target],
    });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  await expect(page.locator(".stack-cube")).toHaveCount(1);
  expect(
    Math.abs((await page.locator(".top-cube").boundingBox())!.width - before),
  ).toBeLessThan(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: info.outputPath("tower-ready.png"),
    fullPage: true,
  });
});

test("fraction work allows correction and identifies completion", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "One representative mathematical interaction",
  );
  await openActivity(page, "fraction-insets", "9-12y");
  await page
    .getByRole("button", { name: "Choose 1/4 inset", exact: true })
    .click();
  for (let i = 0; i < 2; i++)
    await page
      .getByRole("button", { name: "Move one 1/4 to comparison", exact: true })
      .click();
  await expect(
    page.getByRole("heading", { name: "Activity complete", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Return piece 1, 1/4", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Activity complete", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Check my work", exact: true })
    .click();
  await expect(page.locator("#activity-feedback")).not.toBeEmpty();
});

test("number rods distinguish repeated touches from a complete quantity", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "One representative quantity exploration",
  );
  await openActivity(page, "number-rods");
  await page.getByLabel("Rod to explore", { exact: true }).selectOption("3");
  const sections = page.locator(".quantity-section");
  for (const index of [0, 0, 2]) await sections.nth(index).click();
  await page
    .getByRole("button", { name: "Check my work", exact: true })
    .click();
  await expect(page.locator("#activity-feedback")).toContainText(
    "repeats or skips",
  );
  await page
    .getByRole("button", { name: "Count this rod again", exact: true })
    .click();
  for (const index of [0, 1, 2]) await sections.nth(index).click();
  await page
    .getByRole("button", { name: "Check my work", exact: true })
    .click();
  await expect(page.locator("#activity-feedback")).toContainText(
    "Each section has one touch",
  );
  await page.screenshot({
    path: info.outputPath("number-rods.png"),
    fullPage: true,
  });
  await page.reload();
  await expect(page.locator(".quantity-section")).toHaveCount(3);
  await expect(page.locator(".quantity-count-note")).toContainText("3");
  await page
    .getByRole("button", { name: "Check my work", exact: true })
    .click();
  await expect(page.locator("#activity-feedback")).toContainText(
    "Each section has one touch",
  );
});

test("drawing supports a keyboard pencil and exports the learner's marks", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "Drawing export only needs one viewport",
  );
  await openActivity(page, "metal-insets");
  const paper = page.getByRole("application", {
    name: "Metal Insets drawing paper",
    exact: true,
  });
  await paper.focus();
  await paper.press("Space");
  for (let i = 0; i < 8; i++) await paper.press("ArrowDown");
  await paper.press("Space");
  const paths = paper.locator(":scope > path");
  await expect(paths).toHaveCount(1);
  const stroke = await paths.first().getAttribute("d");
  expect(stroke).toContain("L");
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Keep my drawing", exact: true })
    .click();
  const download = await downloadPromise;
  const file = await download.path();
  expect(file).toBeTruthy();
  expect(await readFile(file!, "utf8")).toContain(`d="${stroke}"`);
});

test("scene selection follows its shelf and browser Back restores location", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "Navigation semantics only need one viewport",
  );
  await page.goto("#/room/3-6y/overview");
  await page
    .getByLabel("Classroom views")
    .getByRole("button", { name: "Art", exact: true })
    .click();
  await expect(page.locator(".material-card")).toHaveCount(1);
  await expect(page.locator(".material-card.metal-insets")).toBeVisible();
  await page.screenshot({
    path: info.outputPath("art-shelf.png"),
    fullPage: true,
  });
  await page.locator(".material-card.metal-insets").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".material-card.metal-insets")).toBeFocused();
  await page.reload();
  await expect(
    page
      .getByLabel("Classroom views")
      .getByRole("button", { name: "Art", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("the collection remains usable when WebGL is unavailable", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "Fallback only needs one viewport",
  );
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      contextId: string,
      ...args: unknown[]
    ) {
      if (contextId.includes("webgl")) return null;
      return Reflect.apply(getContext, this, [contextId, ...args]);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto("#/room/3-6y");
  await expect(page.locator(".room-fallback")).toBeVisible();
  await page.locator(".material-card.pink-tower").click();
  await page
    .getByRole("button", { name: "Begin the activity", exact: true })
    .click();
  await expect(page.locator(".cube-choice")).toHaveCount(10);
});
