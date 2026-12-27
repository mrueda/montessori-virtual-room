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
  await page.goto("#/room/3-6y?view=flat");
  await expect(page.locator(".material-card").first()).toBeVisible();
  for (const room of Object.values(rooms)) {
    for (const { id } of materialsForRoom(room)) {
      await page.goto(`#/activity/${id}?age=${room.ageGroup}`);
      await checkLink(room.ageGroup, id);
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
