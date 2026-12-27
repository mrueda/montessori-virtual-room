import { expect, test } from "@playwright/test";

for (const mode of ["2D", "3D"])
  test(`compare school garden observations across three charts in ${mode}`, async ({
    page,
  }, info) => {
    test.setTimeout(75_000);
    const three = mode === "3D";
    const control = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const press = async (...labels: string[]) => {
      for (const name of labels) {
        if (info.project.use.hasTouch) await control(name).tap();
        else await control(name).click();
      }
    };
    await page.goto(three ? "walkthrough/?age=12-18y" : "#/room/12-18y");
    if (three) await press("Projects", "Working with data · 3D");
    else await press("Lightweight 2D", "Working with data");
    const status = page.locator(
      three ? ".workspace .message" : "dialog.studio [role=status]",
    );
    await press("Thursday", "Add 4 litres", "Show me", "Return to my work");
    await expect(status).toContainText("Thursday reads 16 L");
    await press("Check my work");
    await expect(status).toContainText("8 L more");
    await press("Add 4 litres", "Add 4 litres", "Line chart");
    await expect(status).toContainText("temperature line");
    await press("Scatter plot");
    await expect(status).toContainText("Comparison complete");
    await expect(control("Thursday")).toHaveAccessibleDescription(
      "28 degrees Celsius, 24 litres.",
    );
    await press("Remove 4 litres", "Bar chart");
    await expect(status).toContainText("Thursday reads 20 L");
    await press("Start again");
    await expect(control("Thursday")).toHaveAccessibleDescription(
      "28 degrees Celsius, 12 litres.",
    );
  });
