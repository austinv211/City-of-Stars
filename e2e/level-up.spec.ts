import { test, expect } from "./fixtures";
import { admin, must } from "./support/admin";
import { AppShell } from "./pages/AppShell";
import { LevelUpWizard } from "./pages/LevelUpWizard";
import type { Page } from "@playwright/test";

/**
 * Levelling up with the rules engine (R3). The fixture Fighter is a Human
 * Soldier made before builds, so these also cover the legacy path.
 */

async function stored(id: string) {
  const db = admin();
  const character = must(
    await db
      .from("characters")
      .select("level, hp_max, subclass, level_up_pending, build, ability_scores(strength)")
      .eq("id", id)
      .single(),
    "levelled character",
  );
  const features = must(
    await db.from("character_features").select("name").eq("character_id", id),
    "features",
  ).map((f) => f.name);
  return { character, features };
}

/** Put the Fighter at `level` with a level-up waiting, then open their sheet. */
async function pendingLevelUp(
  openAs: (role: "player1") => Promise<Page>,
  id: string,
  level: number,
  subclass: string | null,
) {
  await admin()
    .from("characters")
    .update({ level, subclass, level_up_pending: true })
    .eq("id", id);
  const page = await openAs("player1");
  await page.goto(`/characters/${id}`);
  await new AppShell(page).expectSignedIn();
  const wizard = new LevelUpWizard(page, level + 1);
  await wizard.expectOpen();
  return wizard;
}

test("R3: the DM levels the party; the player's open sheet runs the wizard", async ({
  openAs,
  campaign,
}) => {
  const fighter = campaign.characters.player1;
  await admin()
    .from("characters")
    .update({ level: 4, subclass: "Champion" })
    .eq("id", fighter.id);

  const player = await openAs("player1");
  await player.goto(`/characters/${fighter.id}`);
  await new AppShell(player).expectSignedIn();
  await expect(player.getByRole("heading", { name: fighter.name })).toBeVisible();

  const dm = await openAs("dm");
  await dm.goto("/dm/campaigns");
  await new AppShell(dm).expectSignedIn();
  await dm.getByRole("button", { name: "Level Up Party" }).click();
  const confirm = dm.getByRole("dialog", { name: "Level Up Party" });
  await confirm.getByRole("button", { name: /^Level Up to \d+$/ }).click();
  await expect(confirm).toBeHidden();

  // No reload: the sheet's realtime row update opens the wizard.
  const wizard = new LevelUpWizard(player, 5);
  await wizard.expectOpen();
  await expect(wizard.dialog.getByText("Extra Attack")).toBeVisible();
  await wizard.next();
  await wizard.takeAverage();
  await wizard.next();
  const [, newMax] = await wizard.summaryHp();
  await wizard.apply();

  const { character, features } = await stored(fighter.id);
  expect(character).toMatchObject({ level: 5, hp_max: newMax, level_up_pending: false });
  // d10 average 6, Constitution 13 (+1)
  expect(newMax).toBe(28 + 7);
  expect(features).toContain("Extra Attack");
  expect(character.build).toMatchObject({ selection: { class: "fighter", level: 5 } });
});

test("R3: reaching level 3 asks for a subclass and adds its features", async ({
  openAs,
  campaign,
}) => {
  const fighter = campaign.characters.player1;
  const wizard = await pendingLevelUp(openAs, fighter.id, 2, null);

  await expect(wizard.nextButton).toBeDisabled();
  await wizard.pick("Subclass", "Champion");
  await expect(wizard.dialog.getByText("Improved Critical")).toBeVisible();
  await wizard.next();
  await wizard.takeAverage();
  await wizard.next();
  await wizard.summaryHp();
  await wizard.apply();

  const { character, features } = await stored(fighter.id);
  expect(character).toMatchObject({ level: 3, subclass: "Champion" });
  expect(features).toContain("Improved Critical");
});

test("R3: level 4 brings the ASI feat and another Weapon Mastery", async ({
  openAs,
  campaign,
}) => {
  const fighter = campaign.characters.player1;
  const wizard = await pendingLevelUp(openAs, fighter.id, 3, "Champion");

  await expect(wizard.nextButton).toBeDisabled();
  await wizard.pick("Ability Score Improvement or feat", "Ability Score Improvement");
  await wizard.increase("Ability increases (pick one twice for +2)", "Strength", 2);
  // 2024 Fighters also gain a fourth Weapon Mastery at level 4.
  await wizard.pick("Weapon Mastery", "Longsword");
  await wizard.next();
  await wizard.takeAverage();
  await wizard.next();
  await expect(wizard.dialog.getByText("Strength +2")).toBeVisible();
  await wizard.apply();

  const { character, features } = await stored(fighter.id);
  expect(character).toMatchObject({ level: 4, ability_scores: { strength: 16 } });
  expect(features).toContain("Ability Score Improvement");
  expect(character.build).toMatchObject({
    decisions: { "class:fighter/asi-4": ["ability-score-improvement"] },
  });
});
