import { expect, test } from "@playwright/test";

for (const mode of ["2D", "3D"])
  test(`explore a leaf cell, its nucleus and its DNA in ${mode}`, async ({
    page,
  }, info) => {
    test.setTimeout(90_000);
    const three = mode === "3D";
    const press = async (...labels: string[]) => {
      for (const name of labels) {
        const button = page.getByRole("button", { name, exact: true });
        if (info.project.use.hasTouch) await button.tap();
        else await button.click();
      }
    };
    const status = page.locator(
      three ? ".workspace .message" : "dialog.cell-model [role=status]",
    );
    await page.goto(three ? "walkthrough/?age=12-18y" : "#/room/12-18y");
    if (three) await press("Projects", "Inside a plant cell · 3D");
    else await press("Lightweight 2D", "Inside a plant cell");

    await press("Inspect Nucleus", "Turn model");
    await expect(status).toContainText("Most of the cell’s DNA");
    await press("Show me", "Return to my work");
    await expect(status).toContainText("Most of the cell’s DNA");
    await press("Check my work");
    await expect(status).toContainText("cell wall");
    await press(
      "Cell wall",
      "Cell membrane",
      "Central vacuole",
      "Chloroplast",
      "Mitochondrion",
      "Golgi apparatus",
      "Rough ER",
      "Open nucleus",
      "Nuclear envelope",
      "Nucleolus",
      "Chromatin",
    );
    await expect(status).toContainText("DNA packed with proteins");
    await press("Reveal DNA", "DNA strands", "Turn model");
    await expect(status).toContainText("double helix");
    await press("Base pairs");
    await expect(status).toContainText("Exploration complete");
    await press("Whole cell", "Start again");
    await expect(status).toContainText("Touch a part");
    await expect(status).not.toContainText("Exploration complete");
    if (!three) await press("Close project");
  });
