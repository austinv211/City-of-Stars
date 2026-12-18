import { test, expect } from "./fixtures";
import { AppShell } from "./pages/AppShell";
import { DmEncountersPage } from "./pages/DmEncountersPage";
import { EncounterPage } from "./pages/EncounterPage";
import { admin, must } from "./support/admin";

/**
 * Plan frenzy-save-from-database (R1, R5; #57, decision 0098): with no DM
 * screen open, a vampire's turn at Hunger 5 still asks the frenzy save.
 */

test("R1, R5: the vampire's turn asks the frenzy save with the DM's app closed", async ({
  openAs,
  campaign,
}) => {
  test.setTimeout(150_000);
  const hero = campaign.characters.player1;
  const dm = await openAs("dm");
  await dm.goto("/dm/addons");
  const toggle = dm.getByRole("switch", { name: "Crimson Thirst" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await dm.goto(`/dm/characters/${hero.id}`);
  await dm
    .getByRole("region", { name: "Vampire" })
    .getByRole("button", { name: "Turn into a vampire" })
    .click();
  await expect(dm.getByText("Hunger 1 / 5")).toBeVisible();

  const list = new DmEncountersPage(dm);
  await list.goto();
  await list.runTemplate("Goblin Ambush");
  await expect(new EncounterPage(dm).turnBar).toContainText("'s turn");
  await dm.close();

  const fight = must(
    await admin()
      .from("encounters")
      .select("id")
      .eq("campaign_id", campaign.id)
      .eq("status", "active")
      .single(),
    "running fight",
  );
  const rows = must(
    await admin()
      .from("encounter_participants")
      .select("id, character_id")
      .eq("encounter_id", fight.id),
    "combatants",
  );
  const heroRow = rows.find((r) => r.character_id === hero.id);
  const other = rows.find((r) => r.character_id !== hero.id);
  if (!heroRow || !other) throw new Error("the fight needs the hero and someone else");
  const hunger = must(
    await admin()
      .from("campaign_meters")
      .select("id")
      .eq("campaign_id", campaign.id)
      .eq("addon_key", "hunger")
      .single(),
    "hunger meter",
  );
  must(
    await admin()
      .from("meter_values")
      .upsert(
        { meter_id: hunger.id, character_id: hero.id, value: 5 },
        { onConflict: "meter_id,character_id" },
      )
      .select(),
    "hunger 5",
  );

  const page = await openAs("player1");
  await page.goto(`/characters/${hero.id}`);
  await new AppShell(page).expectSignedIn();

  // The turn moves the way a player's End Turn moves it: no DM app involved.
  for (const id of [other.id, heroRow.id]) {
    must(
      await admin()
        .from("encounters")
        .update({ current_participant_id: id, round: 2 })
        .eq("id", fight.id)
        .select(),
      "turn",
    );
  }

  const prompt = page.getByRole("region", {
    name: "The DM asks for a Wisdom saving throw",
  });
  await expect(prompt.getByText("DC 15")).toBeVisible();
  await expect(
    prompt.getByText("Frenzy check: Hunger is 5. Fail and you frenzy."),
  ).toBeVisible();
});
