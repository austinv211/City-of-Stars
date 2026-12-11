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
        "name, class, species, background, level, status, build, hp_max, speed, darkvision, tool_proficiencies, saving_throw_proficiencies, damage_resistances, ability_scores(*)",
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
      .select("item_name, quantity")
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
  expect(items.length).toBeGreaterThan(0);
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

  // Six spellbook spells, none prepared yet (a level 1 Wizard prepares four),
  // plus Sage's Magic Initiate spell, which is always prepared.
  const leveled = must(
    await admin()
      .from("character_spells")
      .select("name, is_prepared")
      .eq("character_id", idFromUrl(page.url()))
      .gt("level", 0),
    "spells",
  );
  expect(leveled).toHaveLength(7);
  expect(leveled.filter((s) => s.is_prepared)).toHaveLength(1);
});

test("R2: a Dragonborn Fighter picks ancestry, style and masteries", async ({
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

  const { character, features } = await stored(idFromUrl(page.url()));
  expect(character.damage_resistances).toContain("fire");
  expect(features).toEqual(expect.arrayContaining(["Defense", "Breath Weapon (Fire)"]));
});
