import { expect, type Locator, type Page } from "@playwright/test";
import { AppShell } from "./AppShell";
import { fillOpenChoices } from "./choices";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The six-step character creation wizard at /characters/new. */
export class CharacterWizardPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto("/characters/new");
    await new AppShell(this.page).expectSignedIn();
    await this.expectStep(1);
  }

  async expectStep(n: number) {
    await expect(this.page.getByText(`Step ${String(n)} of 6`)).toBeVisible();
  }

  /** Pick `option` from the Radix select labelled `label`. */
  async choose(label: string | RegExp, option: string) {
    await this.page.getByRole("combobox", { name: label }).click();
    await this.page.getByRole("option", { name: option, exact: true }).click();
  }

  async next(to: string) {
    await this.page.getByRole("button", { name: `Next: ${to}` }).click();
  }

  async identity(name: string, species: string, cls: string) {
    await this.page.getByLabel("Character Name").fill(name);
    await this.choose("Species", species);
    await this.choose("Class", cls);
    await this.next("Background");
    await this.expectStep(2);
  }

  /** The background, and its +2/+1 when given (otherwise the default split). */
  async background(background: string, plusTwo?: string, plusOne?: string) {
    await this.choose("Background", background);
    if (plusTwo) await this.choose("+2 Ability Score", plusTwo);
    if (plusOne) await this.choose("+1 Ability Score", plusOne);
    await this.next("Ability Scores");
    await this.expectStep(3);
  }

  /** Standard array, assigned in the order given (STR, DEX, CON, INT, WIS, CHA). */
  async standardArray(
    scores: Record<"STR" | "DEX" | "CON" | "INT" | "WIS" | "CHA", number>,
  ) {
    for (const [ability, score] of Object.entries(scores))
      await this.choose(`${ability} score`, String(score));
    await this.next("Choices");
    await this.expectStep(4);
  }

  /** The card for one choice on the Choices step, by its label. */
  choiceCard(label: string): Locator {
    return this.page.getByRole("region", { name: label, exact: true });
  }

  /** Pick options (by their name) in the choice labelled `label`. */
  async pick(label: string, ...options: string[]) {
    const card = this.choiceCard(label);
    const search = card.getByRole("searchbox").or(card.getByPlaceholder(/^Search /));
    for (const option of options) {
      const name = new RegExp(`^${escape(option)}`);
      // Long lists start short: search for the option, as a player would.
      if ((await search.count()) > 0) await search.first().fill(option);
      await card
        .getByRole("radio", { name })
        .or(card.getByRole("checkbox", { name }))
        .first()
        .click();
    }
    if ((await search.count()) > 0) await search.first().fill("");
  }

  /** Fill every choice still open with its first options; the test doesn't care which. */
  async completeRemainingChoices() {
    await fillOpenChoices(this.page.locator("main"));
  }

  async finishChoices() {
    await this.next("Portrait");
    await this.expectStep(5);
  }

  /** The portrait is optional; this step only moves on. */
  async skipPortrait() {
    await this.page.getByRole("button", { name: /Next: Review$/ }).click();
    await this.expectStep(6);
  }

  async create() {
    await this.page.getByRole("button", { name: "Create Character" }).click();
    await this.page.waitForURL(/\/characters\/[0-9a-f-]{36}$/);
  }
}
