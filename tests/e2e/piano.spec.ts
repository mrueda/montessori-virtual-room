import { test, expect } from "@playwright/test";

for (const mode of ["2D", "3D"]) {
  test("play, listen and match a pitch in " + mode, async ({ page }, info) => {
    test.setTimeout(90000);
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const press = async (name: string) => {
      const b = button(name);
      if (info.project.use.hasTouch) await b.tap();
      else await b.click();
    };
    await page.addInitScript(() => {
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        const el = document.documentElement;
        // The first gesture also starts the 3D room's silent loop for
        // movement sounds. Each piano strike uses a separate one-shot buffer.
        const key = this.loop ? "roomLoops" : "played";
        el.dataset[key] = String(Number(el.dataset[key] || 0) + 1);
        return start.apply(this, args);
      };
    });
    const three = mode === "3D";
    await page.goto(three ? "?age=12-18y&section=music" : "#/room/12-18y");
    if (three) await press("Open Piano");
    else {
      await press("Lightweight 2D");
      await press("Piano");
    }
    const status = page.locator(
      three ? ".workspace .message" : "dialog.piano [role=status]",
    );
    await expect(status).toContainText("Next key E5");
    const strikes = () =>
      page.evaluate(() => Number(document.documentElement.dataset.played || 0));
    const loops = await page.evaluate(() =>
      Number(document.documentElement.dataset.roomLoops || 0),
    );
    expect(loops).toBe(three ? 1 : 0);
    expect(await strikes()).toBe(0);
    await press("Play E5");
    await expect(status).toContainText("D♯5");
    await press("Play D sharp 5");
    expect(await strikes()).toBe(2);
    await press("Show me");
    await press("Return to my work");
    for (const key of "hyhdgfs") await page.keyboard.press(key);
    await expect(status).toContainText("You played the opening");
    await press("Start again");
    const before = await strikes();
    await press("Play Für Elise");
    await expect(button("Play Für Elise")).toBeVisible({ timeout: 15000 });
    expect(await strikes()).toBe(before + 9);
    await expect(status).toContainText("Next key E5");
    await press("Free play");
    await page.keyboard.press("a");
    await expect(status).toContainText("You played G4");
    await press("Match a tone");
    await press("Replay tone");
    await press("Check my work");
    await expect(status).toContainText("The reference is");
    const reference = (await status.innerText()).match(/[A-G][45]/)![0];
    await press("Play " + reference);
    await expect(status).toContainText("tones match");
    const chooser = page.getByRole("combobox", { name: "Tune" });
    await chooser.selectOption({ label: "Twinkle, Twinkle" });
    await expect(status).toContainText("Next key G4");
    await press("Play G4");
    await expect(status).toContainText("Next key G4");
    await press("Play G4");
    await expect(status).toContainText("Next key D5");
    await press("Start again");
    await expect(chooser).toHaveValue("1");
    await chooser.selectOption({ label: "Ode to Joy" });
    await expect(status).toContainText("Next key B4");
    if (!three)
      await expect(
        page.getByRole("link", { name: "Watch the guide in 3D" }),
      ).toHaveAttribute("href", /\?age=12-18y&demo=piano&tune=2$/);
    await press("Play Ode to Joy");
    await press("Stop playing");
    await expect(status).toContainText("Next key B4");
    for (const key of "ddfggfdsaasddss") await page.keyboard.press(key);
    await expect(status).toContainText("You played the opening of Ode to Joy");
    await press(three ? "Put away" : "Close project");
    await expect(button("Play E5")).toHaveCount(0);
    const closed = await strikes();
    await page.keyboard.press("h");
    expect(await strikes()).toBe(closed);
  });
}
