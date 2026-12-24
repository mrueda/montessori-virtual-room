import { test, expect } from "@playwright/test";
for (const mode of ["3D", "2D"])
  test("adolescent community projects in " + mode, async ({ page }, info) => {
    test.setTimeout(110000);
    const three = mode === "3D";
    const press = async (...names: string[]) => {
      for (const name of names) {
        const target = page.getByRole("button", { name, exact: true });
        if (info.project.use.hasTouch) await target.tap();
        else await target.click();
      }
    };
    const open = async (name: string) =>
      three ? press("Projects", name + " · 3D") : press(name);
    await page.goto(three ? "walkthrough/?age=12-18y" : "#/room/12-18y");
    if (!three) await press("Lightweight 2D");
    const status = page.locator(
      three ? ".workspace .message" : "dialog.community [role=status]",
    );
    await open("Rain harvest");
    await press("Run shower");
    await expect(status).toContainText("20 L overflowed");
    await press("Retry shower", "Connect barrel", "Run shower");
    for (const bed of "AAABBBBB")
      await press(
        "Water bed " + bed + (three ? "" : bed === "A" ? " · 3 m²" : " · 5 m²"),
      );
    await expect(status).toContainText("80 L collected");
    await press(three ? "Put away" : "Close project");
    await open("Farm shop");
    await press("Zero scale", "Weigh apple 1", "Show me", "Return to my work");
    await expect(status).toContainText("180 g");
    await press("Weigh apple 2", "Weigh apple 5", "Price order");
    for (const coin of ["2.00", "0.50", "0.20", "0.05"])
      await press((three ? "Give " : "") + "€" + coin);
    await expect(status).toContainText("Change returned €2.75");
    await press("Next customer", "Zero scale");
    await expect(status).toContainText("600 g");
  });
for (const mode of ["3D", "2D"])
  test("science lab plant experiments in " + mode, async ({ page }, info) => {
    test.setTimeout(80000);
    const three = mode === "3D";
    const press = async (...names: string[]) => {
      for (const name of names) {
        const target = page.getByRole("button", { name, exact: true });
        if (info.project.use.hasTouch) await target.tap();
        else await target.click();
      }
    };
    await page.goto(three ? "walkthrough/?age=12-18y" : "#/room/12-18y");
    if (!three) await press("Lightweight 2D");
    const status = page.locator(
      three ? ".workspace .message" : "dialog.community [role=status]",
    );
    if (three) await press("Open science lab");
    await press(
      "Light and growth",
      "Lamp right",
      "Next day",
      "Next day",
      "Lamp left",
      "Next day",
      "Next day",
    );
    await expect(status).toContainText("positive phototropism");
    await press(three ? "Put away" : "Close project");
    if (three) await press("Open science lab");
    await press(
      "Gravity and growth",
      "Turn left",
      "Next day",
      "Next day",
      "Next day",
      "Next day",
    );
    await expect(status).toContainText("negative gravitropism");
    await press("Start again");
    await expect(status).toContainText("Turn the test pot");
  });
