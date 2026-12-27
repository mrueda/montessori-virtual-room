import { expect, test } from "@playwright/test";

test("the public project is linked from school help and the overview", async ({
  page,
}) => {
  const project = page.getByRole("link", { name: "Open source on GitHub" });
  const repository = "https://github.com/mrueda/montessori-virtual-room";
  await page.goto("walkthrough/?age=3-6y");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
  await page.getByRole("button", { name: "How to explore" }).click();
  await expect(project).toBeVisible();
  await expect(project).toHaveAttribute("href", repository);
  await expect(project).toHaveAttribute("target", "_blank");
  await page.keyboard.press("Escape");
  await expect(project).toBeHidden();
  await page.getByRole("link", { name: "Classroom overview" }).click();
  await expect(project).toBeVisible();
  await expect(project).toHaveAttribute("href", repository);
});
