import { test, expect } from "./fixtures";
import { admin, must } from "./support/admin";
import { AppShell } from "./pages/AppShell";
import { fillOpenChoices } from "./pages/choices";

/**
 * Decision 0006 (R6): a character made before builds -- the fixture Fighter,
 * level 3 with no subclass and nothing granted on the sheet -- is shown what
 * the rules say it still needs, and settling it clears the prompt.
 */
test("R6: a legacy character's sheet prompts for its open choices until resolved", async ({
  openAs,
  campaign,
}) => {
  const fighter = campaign.characters.player1;
  const page = await openAs("player1");
  await page.goto(`/characters/${fighter.id}`);
  await new AppShell(page).expectSignedIn();

  const prompt = page.getByRole("region", { name: "Choices to make" });
  await expect(prompt).toBeVisible();
  await prompt.getByRole("button", { name: "Review" }).click();
  // Nothing picked yet: the bar only offers Edit.
  const bar = page.getByRole("region", { name: "Editing" });
  await expect(bar).toContainText("Your sheet");

  await prompt
    .getByRole("region", { name: "Subclass", exact: true })
    .getByRole("radio", { name: /^Champion/ })
    .click();
  await fillOpenChoices(prompt);
  // Picks save from the pinned bar with the rest of the sheet (decision 0017).
  await bar.getByRole("button", { name: "Save", exact: true }).click();
  await expect(bar).toContainText("Your sheet");

  // Saved picks are gone from the list; what's left is the fixed grants.
  await expect(
    prompt.getByRole("region", { name: "Subclass", exact: true }),
  ).toBeHidden();
  await expect(prompt.getByText("Saving throw: Strength")).toBeVisible();
  await prompt.getByRole("button", { name: "Apply missing grants" }).click();
  await expect(prompt).toBeHidden();

  const row = must(
    await admin()
      .from("characters")
      .select("subclass, build, saving_throw_proficiencies")
      .eq("id", fighter.id)
      .single(),
    "resolved character",
  );
  expect(row.subclass).toBe("Champion");
  expect(row.saving_throw_proficiencies).toEqual(
    expect.arrayContaining(["strength", "constitution"]),
  );
  expect(row.build).toMatchObject({
    selection: { class: "fighter", subclass: "champion" },
  });

  // A reload rebuilds from the stored build: still nothing to ask.
  await page.reload();
  await new AppShell(page).expectSignedIn();
  await expect(page.getByRole("heading", { name: fighter.name })).toBeVisible();
  await expect(prompt).toBeHidden();
});
