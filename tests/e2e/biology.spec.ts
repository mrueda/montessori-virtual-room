import { expect, test } from "@playwright/test";

for (const mode of ["2D", "3D"])
  test(`trace circulation and inspect a leaf in ${mode}`, async ({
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
    const open = (name: string) =>
      three ? press("Projects", name + " · 3D") : press(name);
    const status = page.locator(
      three ? ".workspace .message" : "dialog.biology [role=status]",
    );
    await page.goto(three ? "walkthrough/?age=12-18y" : "#/room/12-18y");
    if (!three) await press("Lightweight 2D");
    await open("Human Anatomy Lab");
    await press("Left atrium", "Check my work");
    await expect(status).toContainText("right atrium");
    await press("Right atrium", "Right ventricle", "Lungs");
    await expect(status).toContainText("picks up oxygen");
    await press("Show me", "Return to my work");
    await expect(status).toContainText("picks up oxygen");
    await press("Left atrium", "Left ventricle", "Body tissues");
    await expect(status).toContainText("Full circuit traced");
    await press(three ? "Put away" : "Close project");
    await open("Plant Cell Lab");
    await press(
      "400×",
      "Increase focus",
      "Increase focus",
      "Cell wall",
      "Pin C",
    );
    await expect(status).toContainText("Try another pin");
    await press("Pin A", "Pin D", "Chloroplast");
    await expect(status).toContainText("make sugars");
    await press("Central vacuole", "Pin C", "Pin B", "Nucleus");
    await expect(status).toContainText("All four structures identified");
    await press("Start again");
    await expect(status).toContainText("400×");
  });
