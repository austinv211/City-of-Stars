import { expect, type Locator, type Page } from "@playwright/test";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The level-up dialog a player's sheet opens when the DM levels them. */
export class LevelUpWizard {
  readonly dialog: Locator;

  constructor(page: Page, toLevel: number) {
    this.dialog = page.getByRole("dialog", { name: `Level up to ${String(toLevel)}` });
  }

  async expectOpen() {
    await expect(this.dialog).toBeVisible();
  }

  card(label: string): Locator {
    return this.dialog.getByRole("region", { name: label, exact: true });
  }

  async pick(label: string, option: string) {
    await this.card(label)
      .getByRole("radio", { name: new RegExp(`^${escape(option)}`) })
      .click();
  }

  async increase(label: string, ability: string, times = 1) {
    for (let i = 0; i < times; i++)
      await this.card(label).getByRole("button", { name: `Increase ${ability}` }).click();
  }

  get nextButton(): Locator {
    return this.dialog.getByRole("button", { name: "Next", exact: true });
  }

  async next() {
    await this.nextButton.click();
  }

  async takeAverage() {
    await this.dialog.getByRole("radio", { name: /Take average/ }).click();
  }

  /** The summary's "HP max a → b" as numbers. */
  async summaryHp(): Promise<[number, number]> {
    await expect(this.dialog.getByRole("heading", { name: "Summary" })).toBeVisible();
    const text = (await this.dialog.textContent()) ?? "";
    const m = /HP max\s*(\d+)\s*→\s*(\d+)/.exec(text);
    expect(m, "the summary states the HP change").not.toBeNull();
    return [Number(m?.[1]), Number(m?.[2])];
  }

  async apply() {
    await this.dialog.getByRole("button", { name: "Apply level up" }).click();
    await expect(this.dialog).toBeHidden();
  }
}
