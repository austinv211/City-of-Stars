import { expect, type Locator, type Page } from "@playwright/test";

/** Fill every open choice in `scope` with its first legal options; the test doesn't care which. */
export async function fillOpenChoices(scope: Locator) {
  const open = scope.locator("[data-choice-open='true']");
  for (let guard = 0; guard < 40 && (await open.count()) > 0; guard++) {
    const card = open.first();
    await card
      // Options only: spell choices also have level-filter radios.
      .locator("[data-option][aria-checked=false]:not([disabled])")
      .or(
        card.getByRole("button", { name: /^Increase / }).and(card.locator(":enabled")),
      )
      .first()
      .click();
  }
  await expect(open).toHaveCount(0);
}

/**
 * Settle a legacy sheet's prompt: the subclass (Champion for the fixture's
 * Fighter), every open pick, saved from the pinned bar (decision 0017), then
 * the missing grants applied.
 */
export async function settlePrompt(page: Page, subclass = "Champion") {
  const prompt = page.getByRole("region", { name: "Choices to make" });
  await prompt.getByRole("button", { name: "Review" }).click();
  await prompt
    .getByRole("region", { name: "Subclass", exact: true })
    .getByRole("radio", { name: new RegExp(`^${subclass}`) })
    .click();
  await fillOpenChoices(prompt);
  const bar = page.getByRole("region", { name: "Editing" });
  await bar.getByRole("button", { name: "Save", exact: true }).click();
  await expect(bar).toContainText("Your sheet");
  await prompt.getByRole("button", { name: "Apply missing grants" }).click();
  await expect(prompt).toBeHidden();
}
