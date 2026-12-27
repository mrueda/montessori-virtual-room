import { expect, test, type Page } from "@playwright/test";

async function arrive(page: Page, place: "room" | "hallway" | "yard") {
  const main = page.getByRole("main");
  await expect(main).toHaveAttribute("data-place", place, { timeout: 30_000 });
  await expect(main).toHaveAttribute("aria-busy", "false", { timeout: 30_000 });
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
}

test("prepare, build and restore the Pink Tower one cube at a time", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "One complete work cycle");
  test.setTimeout(120_000);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const moveTen = async (label: string) => {
    for (let i = 0; i < 10; i++) await button(label).click();
  };
  await page.goto("walkthrough/?age=3-6y");
  await arrive(page, "room");
  await button("Explore Pink Tower").click();
  await button("Start with a rolled mat").click();
  await expect(button("Bring the mat")).toBeVisible();
  await button("Move the highlighted object").click();
  await button("Unroll the mat").click();
  await moveTen("Carry a cube to the mat");
  await expect(page.getByRole("button", { name: /Pick up cube/ })).toHaveCount(
    10,
  );
  for (let size = 10; size >= 1; size--) {
    await button(`Pick up cube ${size} of 10`).click();
    await button("Place cube in the center").click();
  }
  await button("Put away").click();
  await expect(page.getByRole("status")).toContainText("Dismantle");
  await moveTen("Lift the top cube");
  await moveTen("Return a cube to the stand");
  await button("Roll up the mat").click();
  await button("Put the mat away").click();
  await expect(button("Move the highlighted object")).toBeHidden();
  await button("Explore Pink Tower").click();
  await expect(button("Start with a rolled mat")).toBeVisible();
  await expect(button("Go to the mat")).toBeVisible();
});

test("walk through a classroom door and enter Lower Elementary from the hall", async ({
  page,
}, info) => {
  test.setTimeout(90_000);
  const touch = info.project.use.hasTouch;
  const press = async (name: string | RegExp) => {
    const target = page.getByRole("button", {
      name,
      exact: typeof name === "string",
    });
    if (touch) await target.tap();
    else await target.click();
  };
  await page.goto("walkthrough/?age=3-6y");
  await arrive(page, "room");
  for (let i = 0; i < 3; i++) await press("Turn right");
  // Exercise the moving door on desktop and the reduced-motion path on touch.
  if (!touch) await page.emulateMedia({ reducedMotion: "no-preference" });
  await press("Exit to hallway");
  await arrive(page, "hallway");
  await expect(page.getByLabel("Change classroom")).toHaveValue("hallway");
  await press("Turn right");
  await press(/^Enter Lower Elementary/);
  await arrive(page, "room");
  await expect(page.getByLabel("Change classroom")).toHaveValue("6-9y");
  await expect(page.locator("canvas")).toHaveCSS("opacity", "1");
  await page.goBack();
  await arrive(page, "hallway");
  await expect(page.getByLabel("Change classroom")).toHaveValue("hallway");
});

test("walking across the schoolyard threshold updates the location both ways", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "Keyboard navigation");
  test.setTimeout(75_000);
  await page.goto("walkthrough/?age=3-6y&place=yard");
  await arrive(page, "yard");
  for (const [key, place] of [
    ["ArrowDown", "hallway"],
    ["ArrowUp", "yard"],
  ] as const) {
    await page.keyboard.down(key);
    try {
      await arrive(page, place);
    } finally {
      await page.keyboard.up(key);
    }
    await expect(page.getByLabel("Change classroom")).toHaveValue(place);
    await expect(page).toHaveURL(
      (url) => url.searchParams.get("place") === place,
    );
  }
});
