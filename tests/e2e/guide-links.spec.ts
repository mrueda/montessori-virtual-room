import { expect, test } from "@playwright/test";
import { materialsForRoom, rooms } from "../../src/content/materials";
import { projectIds, projects } from "../../src/content/en/community";

test("2D work links to a separate guide in the matching classroom", async ({
  page,
  baseURL,
}, info) => {
  test.skip(info.project.name !== "desktop", "Check every room placement once");
  test.setTimeout(90_000);
  const link = page.getByRole("link", {
    name: "Watch the guide in 3D",
    exact: true,
  });
  const checkLink = async (age: string, id: string) => {
    const url = new URL(`?age=${age}&demo=${id}`, baseURL);
    if (id === "market") url.searchParams.set("order", "500");
    await expect(link).toHaveAttribute("href", url.pathname + url.search);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toBeVisible();
  };
  await page.goto("#/room/3-6y");
  await expect(page.locator(".material-card").first()).toBeVisible();
  for (const room of Object.values(rooms)) {
    for (const { id } of materialsForRoom(room)) {
      await page.goto(`#/activity/${id}?age=${room.ageGroup}`);
      await checkLink(room.ageGroup, id);
      const work = new URL(
        `walkthrough/?age=${room.ageGroup}&activity=${id}`,
        baseURL,
      );
      await expect(
        page.getByRole("link", { name: "Open in the 3D classroom" }),
      ).toHaveAttribute("href", work.pathname + work.search);
      await page.getByRole("button", { name: "Show me", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "Watch the movement" }),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "Next step", exact: true })
        .click();
      await expect(page.locator("canvas")).toHaveCount(0);
    }
  }
  await page.goto("#/room/12-18y");
  for (const id of ["science-lab", ...projectIds] as const) {
    const name = id === "science-lab" ? "Start soil study" : projects[id].title;
    await page.getByRole("button", { name, exact: true }).click();
    await checkLink("12-18y", id);
    await page.keyboard.press("Escape");
  }
});

test("the 2D and 3D mats and browser history keep the same Pink Tower", async ({
  page,
}, info) => {
  test.skip(
    info.project.name === "tablet",
    "Cover keyboard and touch once each",
  );
  test.setTimeout(110_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const place2D = page.getByRole("button", {
    name: /^Place selected cube on the mat/,
  });
  const cubes2D = page.locator(".stack-cube");
  const place3D = page.getByRole("button", {
    name: "Place cube in the center",
  });
  const cube = (size: number) =>
    page.getByRole("button", { name: "Pick up cube " + size + " of 10" });
  await page.goto("#/activity/pink-tower?age=3-6y");
  await page.getByRole("button", { name: /^Select cube 10/ }).click();
  await place2D.click();
  await expect(cubes2D).toHaveCount(1);
  await page.getByRole("link", { name: "Open in the 3D classroom" }).click();
  await expect(cube(9)).toBeVisible({ timeout: 30000 });
  await expect(cube(10)).toBeHidden();
  if (info.project.use.hasTouch) {
    await cube(9).tap();
    await place3D.tap();
  } else {
    await cube(9).press("Enter");
    await place3D.press("Enter");
  }
  await expect(cube(9)).toBeHidden();
  await page.getByRole("link", { name: "Lightweight 2D" }).click();
  await expect(cubes2D).toHaveCount(2);
  await page.getByRole("button", { name: /^Select cube 8/ }).click();
  await place2D.click();
  await page.goBack();
  await expect(cube(7)).toBeVisible({ timeout: 30000 });
  await expect(cube(8)).toBeHidden();
  await page
    .getByRole("button", { name: "Return to the room", exact: true })
    .click();
  await expect(page).not.toHaveURL(/activity=/);
  await expect(
    page.getByRole("link", { name: "Lightweight 2D" }),
  ).toHaveAttribute("href", /#\/room\/3-6y$/);
  expect(errors).toEqual([]);
});
