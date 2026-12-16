import type { Locator } from "@playwright/test";
import { test, expect } from "./fixtures";
import { admin, must } from "./support/admin";
import { CharacterWizardPage } from "./pages/CharacterWizardPage";

/**
 * The six-step creation wizard, end to end: what the player picks is what the
 * database stores (R1, R2, R4). player1 already has an active character in
 * the test campaign, so these land as drafts -- the wizard's own rule.
 */

async function stored(id: string) {
  const db = admin();
  const character = must(
    await db
      .from("characters")
      .select(
        "name, class, species, background, level, status, build, hp_max, ac, speed, darkvision, tool_proficiencies, saving_throw_proficiencies, damage_resistances, ability_scores(*)",
      )
      .eq("id", id)
      .single(),
    "created character",
  );
  const skills = must(
    await db
      .from("character_proficiencies")
      .select("skill, is_expertise")
      .eq("character_id", id),
    "proficiencies",
  );
  const features = must(
    await db.from("character_features").select("name, source").eq("character_id", id),
    "features",
  ).map((f) => f.name);
  const spells = must(
    await db.from("character_spells").select("name").eq("character_id", id),
    "spells",
  ).map((s) => s.name);
  const items = must(
    await db
      .from("character_inventory")
      .select("item_name, quantity, is_equipped, weight")
      .eq("character_id", id),
    "inventory",
  );
  return { character, skills, features, spells, items };
}

const idFromUrl = (url: string) => url.split("/").at(-1) ?? "";

test("R1, R2: a Human Rogue gets Skillful, Versatile (Tough) and their background in full", async ({
  openAs,
}) => {
  const page = await openAs("player1");
  const wizard = new CharacterWizardPage(page);

  await wizard.goto();
  await wizard.identity("Wren Halloway", "Human", "Rogue");
  await wizard.background("Criminal", "Dexterity", "Intelligence");
  await wizard.standardArray({ STR: 8, DEX: 15, CON: 13, INT: 14, WIS: 12, CHA: 10 });

  // The background's skills are given, so the Rogue's own picker leaves them out.
  await expect(
    wizard.choiceCard("Skills").getByRole("checkbox", { name: /^Stealth/ }),
  ).toHaveCount(0);
  await wizard.pick("Skillful", "Perception");
  await wizard.pick("Versatile", "Tough");
  await wizard.pick("Skills", "Acrobatics", "Insight", "Investigation", "Persuasion");
  await wizard.pick("Expertise", "Stealth", "Perception");
  await wizard.completeRemainingChoices();
  await wizard.finishChoices();
  await wizard.skipPortrait();

  await expect(page.getByRole("heading", { name: "Wren Halloway" })).toBeVisible();
  await wizard.create();

  const { character, skills, features, items } = await stored(idFromUrl(page.url()));
  expect(character).toMatchObject({
    name: "Wren Halloway",
    class: "Rogue",
    species: "Human",
    background: "Criminal",
    level: 1,
    status: "draft",
    // d8 + Con 13 (+1) + Tough's 2 per level
    hp_max: 11,
    // Leather Armor 11 + Dex 17 (+3), worn from the start.
    ac: 14,
    speed: 30,
  });
  expect(character.saving_throw_proficiencies).toEqual(
    expect.arrayContaining(["dexterity", "intelligence"]),
  );
  expect(character.tool_proficiencies).toEqual(
    expect.arrayContaining(["Thieves' Tools"]),
  );
  // +2/+1 stays a split; every reader adds it back.
  expect(character.ability_scores).toMatchObject({
    dexterity: 15,
    intelligence: 14,
    background_bonus_primary: "dexterity",
    background_bonus_secondary: "intelligence",
  });
  const skill = (name: string) => skills.find((s) => s.skill === name);
  expect(skill("Stealth")?.is_expertise).toBe(true);
  expect(skill("Perception")?.is_expertise).toBe(true);
  expect(skill("Sleight of Hand")).toBeDefined();
  // Versatile's feat and the background's origin feat both land as features.
  expect(features).toEqual(
    expect.arrayContaining(["Tough", "Alert", "Resourceful", "Sneak Attack"]),
  );
  expect(items.filter((i) => i.is_equipped).map((i) => i.item_name)).toEqual([
    "Leather Armor",
  ]);
  // Starting items carry their SRD weight, so carrying capacity counts them.
  expect(items.find((i) => i.item_name === "Leather Armor")?.weight).toBe(10);
  expect(character.build).toMatchObject({
    ruleset: "dnd-2024",
    selection: { species: "human", class: "rogue", background: "criminal", level: 1 },
  });
});

test("R2: an Elf Wizard's lineage gives its spells and darkvision", async ({
  openAs,
}) => {
  const page = await openAs("player1");
  const wizard = new CharacterWizardPage(page);

  await wizard.goto();
  await wizard.identity("Aelar Moonwhisper", "Elf", "Wizard");
  await wizard.background("Sage", "Intelligence", "Constitution");
  await wizard.standardArray({ STR: 8, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 10 });
  await wizard.pick("Elven Lineage", "High Elf");
  await wizard.completeRemainingChoices();
  await wizard.finishChoices();
  await wizard.skipPortrait();
  await wizard.create();

  const { character, spells } = await stored(idFromUrl(page.url()));
  expect(character.darkvision).toBe(60);
  // High Elf: Prestidigitation at level 1; Detect Magic and Misty Step come later.
  expect(spells).toContain("Prestidigitation");
  expect(spells).not.toContain("Misty Step");

  // Six spellbook spells, four of them prepared (decision 0010), plus Sage's
  // Magic Initiate spell, which is always prepared.
  const leveled = must(
    await admin()
      .from("character_spells")
      .select("name, is_prepared")
      .eq("character_id", idFromUrl(page.url()))
      .gt("level", 0),
    "spells",
  );
  expect(leveled).toHaveLength(7);
  expect(leveled.filter((s) => s.is_prepared)).toHaveLength(5);

  // The sheet: Magic Initiate's spell is always prepared and outside the limit.
  await expect(page.getByText("Prepared 4/4")).toBeVisible();
  await expect(page.getByText(/over limit/)).toBeHidden();
  await expect(page.getByText("Always prepared", { exact: true })).toHaveCount(1);
  await expect(page.getByRole("region", { name: "Choices to make" })).toBeHidden();

  // After a Long Rest: swap a prepared spell for one still in the book.
  await page.getByRole("button", { name: "Edit Character" }).click();
  await expect(page.getByRole("button", { name: "Done Editing" })).toBeVisible();
  const nameOf = async (sw: Locator) =>
    ((await sw.getAttribute("aria-label")) ?? "").replace("Prepared: ", "");
  const dropped = await nameOf(page.getByRole("switch", { checked: true }).first());
  const added = await nameOf(page.getByRole("switch", { checked: false }).first());
  await page.getByRole("switch", { name: `Prepared: ${dropped}` }).click();
  await expect(page.getByText("Prepared 3/4")).toBeVisible();
  await page.getByRole("switch", { name: `Prepared: ${added}` }).click();
  await expect(page.getByText("Prepared 4/4")).toBeVisible();
  await page.getByRole("button", { name: "Done Editing" }).click();
  const swapped = must(
    await admin()
      .from("character_spells")
      .select("name, is_prepared")
      .eq("character_id", idFromUrl(page.url()))
      .in("name", [dropped, added]),
    "swapped spells",
  );
  expect(Object.fromEntries(swapped.map((r) => [r.name, r.is_prepared]))).toEqual({
    [dropped]: false,
    [added]: true,
  });

  // The swap is the player's call: nothing asks for the old spell back.
  await page.reload();
  await expect(page.getByText("Prepared 4/4")).toBeVisible();
  await expect(page.getByRole("region", { name: "Choices to make" })).toBeHidden();
});

test("R4: going back to change class keeps species and background picks and asks for the new class's", async ({
  openAs,
}) => {
  const page = await openAs("player1");
  const wizard = new CharacterWizardPage(page);

  await wizard.goto();
  await wizard.identity("Iri Vale", "Elf", "Wizard");
  await wizard.background("Sage");
  await wizard.standardArray({ STR: 8, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 10 });
  await wizard.pick("Elven Lineage", "Wood Elf");
  await expect(wizard.choiceCard("Spellbook spells")).toBeVisible();

  // Back to step 1 and switch to Cleric.
  for (const step of [3, 2, 1]) {
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await wizard.expectStep(step);
  }
  await wizard.choose("Class", "Cleric");
  await wizard.next("Background");
  await wizard.next("Ability Scores");
  await wizard.next("Choices");

  await expect(wizard.choiceCard("Elven Lineage")).toContainText("Wood Elf");
  await expect(wizard.choiceCard("Spellbook spells")).toHaveCount(0);
  await expect(wizard.choiceCard("Divine Order")).toContainText("Choose 1");
  await wizard.completeRemainingChoices();
  await wizard.finishChoices();
  await wizard.skipPortrait();
  await wizard.create();

  const { character, spells } = await stored(idFromUrl(page.url()));
  expect(character).toMatchObject({ class: "Cleric", species: "Elf", speed: 35 });
  expect(spells).toContain("Druidcraft");
  expect(character.build).toMatchObject({ selection: { class: "cleric" } });
  // None of the Wizard class's picks is stored (Sage's Magic Initiate (Wizard) is).
  expect(
    Object.keys((character.build as { decisions: object }).decisions).join(),
  ).not.toMatch(/class:wizard/);
});

test("R1, R2: a Dragonborn Fighter picks ancestry, style and masteries, and starts in armor", async ({
  openAs,
}) => {
  const page = await openAs("player1");
  const wizard = new CharacterWizardPage(page);

  await wizard.goto();
  await wizard.identity("Kava Ironscale", "Dragonborn", "Fighter");
  await wizard.background("Soldier", "Strength", "Constitution");
  await wizard.standardArray({ STR: 15, DEX: 13, CON: 14, INT: 8, WIS: 12, CHA: 10 });
  await wizard.pick("Draconic Ancestry", "Red");
  await wizard.pick("Fighting Style", "Defense");
  await wizard.pick("Weapon Mastery", "Greatsword", "Longsword", "Javelin");
  await wizard.completeRemainingChoices();
  await wizard.finishChoices();
  await wizard.skipPortrait();
  await wizard.create();

  const { character, features, items } = await stored(idFromUrl(page.url()));
  expect(character.damage_resistances).toContain("fire");
  // Option A's Chain Mail is worn: 16, +1 for Defense.
  expect(items.filter((i) => i.is_equipped).map((i) => i.item_name)).toEqual([
    "Chain Mail",
  ]);
  expect(character.ac).toBe(17);
  // The sheet works out the same AC, so it has nothing to offer instead.
  await page.getByRole("button", { name: "Edit Character" }).click();
  const fromArmor = page.getByText("AC from armor").locator("xpath=..");
  await expect(fromArmor).toContainText("17");
  await expect(fromArmor.getByRole("button", { name: "Use" })).toHaveCount(0);
  expect(features).toEqual(expect.arrayContaining(["Defense", "Breath Weapon (Fire)"]));
});

test("R2: a new Fighter's carried weapons are live attacks that follow STR", async ({
  openAs,
}) => {
  const page = await openAs("player1");
  const wizard = new CharacterWizardPage(page);

  await wizard.goto();
  await wizard.identity("Bram Tallow", "Human", "Fighter");
  await wizard.background("Soldier", "Strength", "Constitution");
  await wizard.standardArray({ STR: 15, DEX: 13, CON: 14, INT: 8, WIS: 12, CHA: 10 });
  await wizard.pick("Fighting Style", "Defense");
  await wizard.pick("Weapon Mastery", "Greatsword", "Longsword", "Javelin");
  await wizard.completeRemainingChoices();
  await wizard.finishChoices();
  await wizard.skipPortrait();
  await wizard.create();
  const id = idFromUrl(page.url());

  // STR 15 + 2 from Soldier = 17 (+3), proficiency +2.
  const attack = (name: string) =>
    page.locator("[data-attack]").filter({ has: page.getByText(name, { exact: true }) });
  await expect(attack("Greatsword")).toContainText("Hit: +5 · 2d6+3 slashing");
  await expect(attack("Greatsword")).toContainText("Graze");
  await expect(attack("Greatsword")).toContainText("Carried");
  await expect(attack("Javelin")).toContainText("Hit: +5 · 1d6+3 piercing");
  // Flail mastery wasn't picked, so it shows none.
  await expect(attack("Flail")).not.toContainText("Sap");

  // Nothing is stored per weapon: raise STR and the numbers follow. The
  // table holds the base score; Soldier's +2 still applies (18 + 2 = 20).
  must(
    await admin()
      .from("ability_scores")
      .update({ strength: 18 })
      .eq("character_id", id)
      .select("character_id")
      .single(),
    "raise STR",
  );
  await page.reload();
  await expect(attack("Greatsword")).toContainText("Hit: +7 · 2d6+5 slashing");
});

const DOLLARS = {
  kind: "decimal",
  name: "Dollars",
  gpValue: 10000,
  denominations: [
    { id: "usd", name: "Dollar", symbol: "$", value: 100 },
    { id: "cent", name: "Cent", symbol: "¢", value: 1 },
  ],
};

test("R13, R15: in a Dollars campaign prices read in dollars and starting gold arrives as money", async ({
  campaign,
  openAs,
}) => {
  must(
    await admin()
      .from("campaigns")
      .update({ currency: DOLLARS })
      .eq("id", campaign.id)
      .select("id")
      .single(),
    "dollars campaign",
  );
  const page = await openAs("player1");
  const wizard = new CharacterWizardPage(page);

  await wizard.goto();
  await wizard.identity("Dana Cortez", "Human", "Fighter");
  await wizard.background("Soldier", "Strength", "Constitution");
  await wizard.standardArray({ STR: 15, DEX: 13, CON: 14, INT: 8, WIS: 12, CHA: 10 });
  // Fighter option A: "...Dungeoneer's Pack, and 4 GP" at $100 a GP.
  await expect(page.getByText(/Dungeoneer's Pack, and \$400$/)).toBeVisible();
  await expect(page.getByText(/\d GP\b/)).toHaveCount(0);
  await wizard.completeRemainingChoices();
  await wizard.finishChoices();
  await wizard.skipPortrait();
  await wizard.create();

  const id = idFromUrl(page.url());
  const { items } = await stored(id);
  expect(items.map((i) => i.item_name)).not.toContain("Gold Pieces");
  const { money } = must(
    await admin().from("characters").select("money").eq("id", id).single(),
    "money",
  );
  // Fighter A's 4 GP and Soldier A's 14 GP: 18 GP is $1,800.
  expect(money).toEqual({ cent: 180_000 });
  await expect(page.getByLabel("Balance")).toHaveText("$1,800");
});
