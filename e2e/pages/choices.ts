import { expect, type Locator } from "@playwright/test";

/** Fill every open choice in `scope` with its first legal options; the test doesn't care which. */
export async function fillOpenChoices(scope: Locator) {
  const open = scope.locator("[data-choice-open='true']");
  for (let guard = 0; guard < 40 && (await open.count()) > 0; guard++) {
    const card = open.first();
    await card
      .locator(
        "[role=radio]:not([disabled]), [role=checkbox][aria-checked=false]:not([disabled])",
      )
      .or(card.getByRole("button", { name: /^Increase / }).and(card.locator(":enabled")))
      .first()
      .click();
  }
  await expect(open).toHaveCount(0);
}
