import { expect, test } from "@playwright/test";

test("school help and the 2D collection credit the project and its character models", async ({
  page,
  baseURL,
}) => {
  const project = page.getByRole("link", { name: "Open source on GitHub" });
  const repository = "https://github.com/mrueda/montessori-virtual-room";
  const credits = page.getByText("About & credits", { exact: true });
  const studio = page.getByRole("link", { name: "Avatar Studio", exact: true });
  await page.goto("walkthrough/?age=3-6y");
  await expect(page.locator("#opening")).toHaveCount(0, { timeout: 30_000 });
  await page.getByRole("button", { name: "How to explore" }).click();
  await expect(project).toBeVisible();
  await expect(project).toHaveAttribute("href", repository);
  await expect(project).toHaveAttribute("target", "_blank");
  await expect(studio).toBeHidden();
  await credits.press("Enter");
  await expect(studio).toBeVisible();
  await expect(studio).toHaveAttribute(
    "href",
    "https://github.com/memoriesrohit/avatar-studio",
  );
  await expect(
    page.getByRole("link", { name: "Microsoft Rocketbox Avatar Library" }),
  ).toHaveAttribute("href", "https://github.com/microsoft/Microsoft-Rocketbox");
  for (const [label, file] of [
    ["Model sources", "source.md"],
    ["Avatar Studio MIT license", "LICENSE.txt"],
    ["Rocketbox MIT notice", "THIRD_PARTY_NOTICES.md"],
  ]) {
    const url = new URL("guide/" + file, baseURL);
    await expect(page.getByRole("link", { name: label })).toHaveAttribute(
      "href",
      url.pathname,
    );
    const response = await page.request.get(url.href);
    expect(response.ok()).toBe(true);
    expect(await response.text()).toContain(
      file === "LICENSE.txt" ? "Rohit Biradar" : "Microsoft Rocketbox",
    );
  }
  await page.keyboard.press("Escape");
  await expect(project).toBeHidden();
  await page.getByRole("link", { name: "Lightweight 2D" }).click();
  await expect(project).toBeVisible();
  await expect(project).toHaveAttribute("href", repository);
  const about = page.getByRole("button", { name: "About", exact: true });
  await about.click();
  await credits.click();
  await expect(studio).toBeVisible();
  await page.getByRole("button", { name: "Close approach" }).click();
  await expect(about).toBeFocused();
  await expect(studio).toBeHidden();
});
