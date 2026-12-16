import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";
import { AppShell } from "./pages/AppShell";
import { CharacterWizardPage } from "./pages/CharacterWizardPage";
import { DmEncountersPage } from "./pages/DmEncountersPage";
import { EncounterPage } from "./pages/EncounterPage";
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

/** Sets a vampire's meter straight in the database, as set-up. */
async function setMeter(
  campaignId: string,
  characterId: string,
  key: string,
  value: number,
) {
  const meter = must(
    await admin()
      .from("campaign_meters")
      .select("id")
      .eq("campaign_id", campaignId)
      .eq("addon_id", "crimson-thirst")
      .eq("addon_key", key)
      .single(),
    `${key} meter`,
  );
  must(
    await admin()
      .from("meter_values")
      .upsert(
        { meter_id: meter.id, character_id: characterId, value },
        {
          onConflict: "meter_id,character_id",
        },
      )
      .select(),
    `${key} value`,
  );
}

test("R3, R4, R9: at Hunger 5 a turn brings a frenzy save; failing it frenzies until the DM ends it", async ({
  openAs,
  campaign,
}) => {
  test.setTimeout(150_000);
  const hero = campaign.characters.player1;
  const dm = await openAs("dm");
  await switchOn(dm);
  await dm.goto(`/dm/characters/${hero.id}`);
  await dm
    .getByRole("region", { name: "Vampire" })
    .getByRole("button", { name: "Turn into a vampire" })
    .click();
  await expect(dm.getByText("Hunger 1 / 5")).toBeVisible();
  await setMeter(campaign.id, hero.id, "hunger", 5);

  await test.step("R3: the vampire's turn sends the save, once", async () => {
    const list = new DmEncountersPage(dm);
    await list.goto();
    await list.runTemplate("Goblin Ambush");
    const encounter = new EncounterPage(dm);
    // Wait for the opening turn to show: the run starts it just after the
    // screen first loads, and clicking before then overshoots. Then move
    // off it, since only a new turn sends the save.
    await expect(encounter.turnBar).toContainText("'s turn");
    const before = await encounter.turnBar.textContent();
    await encounter.nextTurnButton.click();
    await expect(encounter.turnBar).not.toHaveText(before ?? "");
    await encounter.advanceTo(hero.name);
    await expect
      .poll(async () => {
        const { count } = await admin()
          .from("roll_requests")
          .select("id", { count: "exact", head: true })
          .eq("campaign_id", campaign.id);
        return count;
      })
      .toBe(1);
  });

  const page = await openAs("player1");
  await page.goto(`/characters/${hero.id}`);
  await new AppShell(page).expectSignedIn();
  const panel = page.getByRole("region", { name: "Vampire" });

  await test.step("R3, R4: the player fails the DC 15 Wisdom save and frenzies", async () => {
    const prompt = page.getByRole("region", {
      name: "The DM asks for a Wisdom saving throw",
    });
    await expect(prompt.getByText("DC 15")).toBeVisible();
    await prompt.getByRole("button", { name: "Table dice" }).click();
    await prompt.getByLabel("What the d20 shows").fill("1");
    await prompt.getByRole("button", { name: "Send" }).click();
    await expect(panel.getByRole("status", { name: "Frenzied" })).toContainText(
      "It ends when you feed or the DM ends it.",
    );
  });

  await test.step("R9: the portrait turns crimson", async () => {
    await expect(page.locator("[data-frenzied]").first()).toBeVisible();
  });

  await test.step("R4: the DM ends the frenzy; the player's sheet calms", async () => {
    await dm.goto(`/dm/characters/${hero.id}`);
    await dm.getByRole("button", { name: "End the frenzy" }).click();
    await expect(
      dm.getByRole("button", { name: "Call for a frenzy check" }),
    ).toBeVisible();
    await expect(panel.getByRole("status", { name: "Frenzied" })).toHaveCount(0);
  });
});

test("R10: a vampire's long rest closes the coffin on every screen, in place of their Wild Forms scene", async ({
  openAs,
  campaign,
}) => {
  test.setTimeout(120_000);
  const hero = campaign.characters.player1;
  const dm = await openAs("dm");
  await switchOn(dm);
  const wildForms = dm.getByRole("switch", { name: "Wild Forms" });
  await wildForms.click();
  await expect(wildForms).toHaveAttribute("aria-checked", "true");
  await dm.goto(`/dm/characters/${hero.id}`);
  await dm
    .getByRole("region", { name: "Vampire" })
    .getByRole("button", { name: "Turn into a vampire" })
    .click();
  await expect(dm.getByText("Hunger 1 / 5")).toBeVisible();

  const page = await openAs("player1");
  await page.goto(`/characters/${hero.id}`);
  await new AppShell(page).expectSignedIn();
  await expect(page.getByRole("group", { name: "Rest scene" })).toBeVisible();

  await page.getByRole("button", { name: "Long Rest", exact: true }).click();
  const mine = page.locator("[data-rest='coffin']").first();
  await expect(mine).toBeAttached();
  await expect(page.getByText("Long rest, in the coffin.")).toBeAttached();
  await expect(dm.locator("[data-rest='coffin']").first()).toBeAttached();
  await expect(page.locator("[data-rest='campfire']")).toHaveCount(0);
  await expect(dm.locator("[data-rest='campfire']")).toHaveCount(0);
  await expect(mine).toBeHidden({ timeout: 6_000 });
});
