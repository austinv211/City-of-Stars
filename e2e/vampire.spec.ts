import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";
import { AppShell } from "./pages/AppShell";
import { CharacterWizardPage } from "./pages/CharacterWizardPage";
import { admin, must } from "./support/admin";

/**
 * Plan crimson-thirst-addon 4a (R1, R2, R8; decisions 0073, 0074, 0077,
 * 0078): the DM turns a character, Hunger starts at 1 and shows to the
 * table, healing raises it, rests restore nothing, and the DM cures them.
 * When the DM allows it, a player can start a new character as a vampire.
 */

async function switchOn(dm: Page) {
  await dm.goto("/dm/addons");
  const toggle = dm.getByRole("switch", { name: "Crimson Thirst" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
}

async function hp(id: string) {
  return must(
    await admin().from("characters").select("hp_current, hit_dice_current").eq("id", id).single(),
    "character",
  );
}

test("R1, R2, R8: turned by the DM, a vampire heals with Hunger and not by resting", async ({
  openAs,
  campaign,
}) => {
  test.setTimeout(120_000);
  const hero = campaign.characters.player1;
  await admin().from("characters").update({ hp_current: 3 }).eq("id", hero.id);

  const dm = await openAs("dm");
  await switchOn(dm);
  await dm.goto(`/dm/characters/${hero.id}`);
  const dmPanel = dm.getByRole("region", { name: "Vampire" });

  await test.step("R1: the DM turns the character; Hunger starts at 1", async () => {
    await dmPanel.getByRole("button", { name: "Turn into a vampire" }).click();
    await expect(dmPanel.getByRole("meter", { name: "Hunger" })).toHaveAttribute(
      "aria-valuenow",
      "1",
    );
  });

  const page = await openAs("player1");
  await page.goto(`/characters/${hero.id}`);
  await new AppShell(page).expectSignedIn();
  const panel = page.getByRole("region", { name: "Vampire" });

  await test.step("R2: the player sees Hunger 1 / 5 and can't set it by hand", async () => {
    await expect(panel.getByText("Hunger 1 / 5")).toBeVisible();
    await expect(panel.getByRole("button", { name: "Raise Hunger" })).toHaveCount(0);
  });

  await test.step("R8: healing raises Hunger by 1 and restores HP", async () => {
    await panel.getByRole("button", { name: "Heal: +1 Hunger" }).click();
    await expect(panel.getByRole("status")).toContainText(/Healed \d+ HP\./);
    await expect(panel.getByText("Hunger 2 / 5")).toBeVisible();
    await expect.poll(async () => (await hp(hero.id)).hp_current).toBeGreaterThan(3);
  });

  await test.step("R8: a Long Rest restores no HP or Hit Dice", async () => {
    await admin().from("characters").update({ hp_current: 2, hit_dice_current: 1 }).eq("id", hero.id);
    await page.reload();
    const rested = page.waitForResponse(
      (r) => r.url().includes("/rest/v1/characters") && r.request().method() === "PATCH",
    );
    await page.getByRole("button", { name: "Long Rest" }).click();
    await rested;
    expect(await hp(hero.id)).toEqual({ hp_current: 2, hit_dice_current: 1 });
  });

  await test.step("R8: a Short Rest says why it heals nothing", async () => {
    await page.getByRole("button", { name: "Short Rest" }).click();
    const rest = page.getByRole("dialog", { name: "Short Rest" });
    await expect(rest.getByRole("status")).toContainText("A vampire heals only with Hunger.");
    await rest.getByRole("button", { name: "Cancel" }).click();
  });

  await test.step("R2: Hunger shows on the character's card", async () => {
    await page.goto("/characters");
    const card = page.getByRole("meter", { name: "Hunger" }).first();
    await expect(card).toHaveAttribute("aria-valuenow", "2");
  });

  await test.step("R1: the DM cures them; the panel goes", async () => {
    await dm.reload();
    await dmPanel.getByRole("button", { name: `Cure ${hero.name}` }).click();
    await expect(dmPanel.getByRole("button", { name: "Turn into a vampire" })).toBeVisible();
    await page.goto(`/characters/${hero.id}`);
    await expect(page.getByRole("heading", { name: hero.name })).toBeVisible();
    await expect(panel).toHaveCount(0);
  });
});

test("R1: when the DM allows it, a new character can start as a vampire", async ({
  openAs,
}) => {
  test.setTimeout(120_000);
  const dm = await openAs("dm");
  await switchOn(dm);
  await dm
    .getByRole("article", { name: "Crimson Thirst" })
    .getByRole("button", { name: "Details" })
    .click();
  const saved = dm.waitForResponse(
    (r) => r.url().includes("campaign_addons") && r.request().method() === "PATCH",
  );
  const allow = dm.getByRole("checkbox", { name: /Players can start as a vampire/ });
  await allow.click();
  await saved;
  await expect(allow).toBeChecked();

  const page = await openAs("player1");
  const wizard = new CharacterWizardPage(page);
  await wizard.goto();
  await wizard.identity("Vela Mournhold", "Human", "Rogue");
  await wizard.background("Criminal", "Dexterity", "Intelligence");
  await wizard.standardArray({ STR: 8, DEX: 15, CON: 13, INT: 14, WIS: 12, CHA: 10 });
  await wizard.completeRemainingChoices();
  await wizard.finishChoices();
  await wizard.skipPortrait();

  await page.getByRole("checkbox", { name: "Start Vela Mournhold as a vampire" }).check();
  await wizard.create();

  const panel = page.getByRole("region", { name: "Vampire" });
  await expect(panel.getByText("Hunger 1 / 5")).toBeVisible();
});
