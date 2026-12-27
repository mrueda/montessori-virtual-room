import { expect, test } from "@playwright/test";

for (const mode of ["2D", "3D"])
  test(`read, resize and resume classic books in ${mode}`, async ({
    page,
  }, info) => {
    test.setTimeout(75_000);
    const three = mode === "3D";
    const press = async (name: string) => {
      const button = page.getByRole("button", { name, exact: true });
      if (info.project.use.hasTouch) await button.tap();
      else await button.click();
    };
    const downloads: string[] = [];
    page.on("request", (request) => {
      const book = request.url().match(/\/books\/(\w+)\.json$/);
      if (book) downloads.push(book[1]);
    });
    await page.goto(
      three ? "walkthrough/?age=12-18y&section=study" : "#/room/12-18y",
    );
    if (!three) await press("Lightweight 2D");
    await press(three ? "Open library" : "Study library");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toHaveAccessibleName("Study library");
    expect(downloads).toEqual([]);
    const alice = "Alice’s Adventures in Wonderland";
    const chapter = dialog.getByRole("article");
    await press(alice);
    await expect(chapter).toHaveAccessibleName(/Down the Rabbit-Hole/);
    expect(downloads).toEqual(["alice"]);
    await press("Increase text size");
    await expect(chapter).toHaveCSS("font-size", "24px");
    await press("Next chapter");
    await expect(chapter).toHaveAccessibleName(/The Pool of Tears/);
    await chapter.evaluate((el) => el.scrollTo(0, 360));
    await expect
      .poll(() => chapter.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(300);
    await press("Back to books");
    await press(alice);
    await expect(chapter).toHaveAccessibleName(/The Pool of Tears/);
    await expect
      .poll(() => chapter.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(300);
    await page.keyboard.press("ArrowLeft");
    await expect(chapter).toHaveAccessibleName(/Down the Rabbit-Hole/);
    await press("Back to books");
    await press("The Wonderful Wizard of Oz");
    await expect(chapter).toHaveAccessibleName(/The Cyclone/);
    await dialog
      .getByRole("combobox", { name: "Choose chapter" })
      .selectOption("23");
    await expect(chapter).toHaveAccessibleName(/Home Again/);
    await expect(
      dialog.getByRole("button", { name: "Next chapter" }),
    ).toBeDisabled();
    await press("Back to books");
    await press("A Christmas Carol");
    await expect(chapter).toHaveAccessibleName(/Marley’s Ghost/);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });
