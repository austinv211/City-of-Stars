import { test, expect } from "./fixtures";
import { admin, must } from "./support/admin";
import { AppShell } from "./pages/AppShell";
import { CharacterWizardPage } from "./pages/CharacterWizardPage";

/**
 * Decision 0011: rebuilding keeps who the character is and starts every
 * rules choice over, as a new character; the original is left alone.
 */

const FLAVOR = {
  portrait_url: "https://images.invalid/isolde/portrait-1.png",
  art_url: "https://images.invalid/isolde/art-1.png",
  backstory: "Held the bridge at Varrow alone.",
  alignment: "Lawful Good",
  personality_traits: "Polishes her shield when nervous.",
  ideals: "Duty",
  bonds: "Her old company",
  flaws: "Never retreats",
  features_notes: "Knighted by the river lords",
};

const COLUMNS =
  "name, class, species, level, status, campaign_id, portrait_url, art_url, backstory, alignment, personality_traits, ideals, bonds, flaws, features_notes";

test("R1–R5: a player rebuilds their character as a new level 1 draft with the same story", async ({
  openAs,
  campaign,
}) => {
  const isolde = campaign.characters.player1;
  must(
    await admin().from("characters").update(FLAVOR).eq("id", isolde.id).select("id"),
    "flavor",
  );

  const page = await openAs("player1");
  await page.goto(`/characters/${isolde.id}`);
  await new AppShell(page).expectSignedIn();
  await page.getByRole("button", { name: "Rebuild", exact: true }).click();

  const wizard = new CharacterWizardPage(page);
  await wizard.expectStep(1);
  await expect(page.getByRole("note", { name: "Rebuilding" })).toContainText(
    `Rebuilding ${isolde.name}`,
  );
  // Who she is comes along; the rules start blank.
  await expect(page.getByLabel("Character Name")).toHaveValue(isolde.name);
  await expect(page.getByRole("combobox", { name: "Species" })).toHaveText(/Choose/);
  await expect(page.getByRole("combobox", { name: "Class" })).toHaveText(/Choose/);

  await wizard.identity(isolde.name, "Elf", "Wizard");
  await expect(page.getByLabel(/Backstory/)).toHaveValue(FLAVOR.backstory);
  await wizard.background("Sage");
  await wizard.standardArray({ STR: 8, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 10 });
  await wizard.completeRemainingChoices();
  await wizard.finishChoices();
  await wizard.skipPortrait();
  await wizard.create();

  const newId = page.url().split("/").at(-1) ?? "";
  expect(newId).not.toBe(isolde.id);
  const rebuilt = must(
    await admin().from("characters").select(COLUMNS).eq("id", newId).single(),
    "rebuilt character",
  );
  expect(rebuilt).toMatchObject({
    ...FLAVOR,
    name: isolde.name,
    class: "Wizard",
    species: "Elf",
    level: 1,
    // Isolde is still the active character, so the rebuild waits as a draft.
    status: "draft",
    campaign_id: campaign.id,
  });

  const original = must(
    await admin().from("characters").select(COLUMNS).eq("id", isolde.id).single(),
    "original character",
  );
  expect(original).toMatchObject({
    ...FLAVOR,
    class: "Fighter",
    species: "Human",
    level: 3,
    status: "active",
  });
});

test("R4: only the owner is offered Rebuild", async ({ openAs, campaign }) => {
  const isolde = campaign.characters.player1;

  const dm = await openAs("dm");
  await dm.goto(`/dm/characters/${isolde.id}`);
  await expect(dm.getByRole("heading", { name: isolde.name })).toBeVisible();
  await expect(dm.getByRole("button", { name: "Edit Character" })).toBeVisible();
  await expect(dm.getByRole("button", { name: "Rebuild", exact: true })).toHaveCount(0);

  // Someone else's character in the link starts a fresh creator, not a rebuild.
  const other = await openAs("player2");
  await other.goto(`/characters/new?from=${isolde.id}`);
  await new CharacterWizardPage(other).expectStep(1);
  await expect(other.getByLabel("Character Name")).toHaveValue("");
  await expect(other.getByRole("note", { name: "Rebuilding" })).toHaveCount(0);
});
