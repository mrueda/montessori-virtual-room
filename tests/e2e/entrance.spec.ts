import { expect, test, type Page } from "@playwright/test";

async function arrive(page: Page, place: "entrance" | "hallway") {
  const school = page.getByRole("main");
  await expect(school).toHaveAttribute("data-place", place, {
    timeout: 55_000,
  });
  await expect(school).toHaveAttribute("aria-busy", "false", {
    timeout: 30_000,
  });
  await expect(page.getByLabel("Change classroom")).toHaveValue(place);
  await expect(page.locator("canvas")).toHaveCSS("opacity", "1");
}

test("meet the assistant at the entrance and go inside through the double doors", async ({
  page,
}, info) => {
  test.setTimeout(90_000);
  const touch = info.project.use.hasTouch;
  const press = async (name: string) => {
    const button = page.getByRole("button", { name, exact: true });
    if (touch) await button.tap();
    else await button.click();
  };
  await page.goto(".");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
  await arrive(page, "entrance");
  const entrance = page.getByRole("group", { name: "School entrance" });
  for (const name of ["Virtual tour", "Enter school"]) {
    const option = entrance.getByRole("button", { name, exact: true });
    await expect(option).toBeInViewport({ ratio: 1 });
    await option.click({ trial: true });
  }
  await press("Meet the assistant");
  const tours = page.getByRole("dialog", { name: "Guided tours" });
  await expect(tours).toBeVisible();
  await press("Close tours");
  await expect(tours).toBeHidden();

  // Exercise the moving doors on desktop and reduced motion on touch.
  if (!touch) await page.emulateMedia({ reducedMotion: "no-preference" });
  await press("Enter school");
  await arrive(page, "hallway");
  const hallway = page.url();
  expect(new URL(hallway).searchParams.get("place")).toBe("hallway");
  await press("School map");
  await press("Front entrance");
  await arrive(page, "entrance");
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("place") === "entrance",
  );
  await page.goBack();
  await arrive(page, "hallway");
  await expect(page).toHaveURL(hallway);
});

test("walk straight up the path and through the front door with the keyboard", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "Keyboard navigation");
  test.setTimeout(100_000);
  await page.goto(".");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
  await arrive(page, "entrance");
  await page.keyboard.down("ArrowUp");
  try {
    await arrive(page, "hallway");
  } finally {
    await page.keyboard.up("ArrowUp");
  }
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("place") === "hallway",
  );
});
