import { expect, test } from "@playwright/test";

for (const mode of ["2D", "3D"])
  test(`record soil percentages and compare net income in ${mode}`, async ({
    page,
  }, info) => {
    test.setTimeout(95_000);
    const three = mode === "3D";
    const press = async (...labels: string[]) => {
      for (const name of labels) {
        const button = page.getByRole("button", { name, exact: true });
        if (info.project.use.hasTouch) await button.tap();
        else await button.click();
      }
    };
    const open = (name: string) =>
      three ? press("Projects", name + " · 3D") : press(name);
    await page.goto(three ? "walkthrough/?age=12-18y" : "#/room/12-18y");
    if (!three) await press("Lightweight 2D");
    const status = page.locator(
      three ? ".workspace .message" : "dialog.studio [role=status]",
    );
    await open("Field notebook");
    await press("Check my work");
    await expect(status).toContainText("30 ÷ 50 × 100 = 60%");
    await press("60%", "30%", "10%", "30%", "40%", "30%");
    await expect(status).toContainText("Both samples total 100%");
    await press("Kitchen garden", "Orchard");
    await expect(status).toContainText("Notebook complete");
    await press(three ? "Put away" : "Close project");
    await open("Harvest spreadsheet");
    await press("B2", "Multiply", "C2", "Show me", "Return to my work");
    await expect(status).toContainText("Calculate net income");
    await press("E2", "Subtract", "D2", "Fill down");
    await expect(status).toContainText("Pears €19.00");
    await press("Add 1 kg of pears", "Add 1 kg of pears");
    await expect(status).toContainText("At 9 kg, pears first earn more");
    await press("Start again");
    await expect(status).toContainText("Calculate apple sales");
  });
