import { test, expect } from "./fixtures";
import { admin, must } from "./support/admin";
import { AppShell } from "./pages/AppShell";

/**
 * R9: the DM starts a library monster from a 2024 SRD stat block: search,
 * pick, the form pre-fills, save. The stat blocks come from ruleset_content,
 * so nothing leaves the local stack.
 */
test("R9: the DM adds a 2024 Goblin Warrior to the library", async ({ openAs, campaign }) => {
  const page = await openAs("dm");
  await page.goto("/dm/monsters");
  await new AppShell(page).expectSignedIn();

  await page.getByRole("button", { name: "New Monster" }).click();
  const dialog = page.getByRole("dialog", { name: "New Monster" });
  await dialog.getByLabel("Search 2024 monsters").fill("goblin");
  await dialog.getByRole("button", { name: /^Goblin Warrior/ }).click();
  await expect(dialog.getByRole("button", { name: /^Goblin Boss/ })).toBeHidden();
  // 2024 Initiative comes from the stat block, not from DEX alone.
  await expect(dialog.getByLabel("Initiative")).toHaveValue("2");
  await expect(dialog.getByLabel("Notes")).toHaveValue(/Stealth \+6/);
  await dialog.getByRole("button", { name: "Create Monster" }).click();
  await expect(dialog).toBeHidden();

  const goblin = must(
    await admin()
      .from("custom_monsters")
      .select("name, hp, ac, cr, xp, type, dex_score, default_initiative, actions")
      .eq("campaign_id", campaign.id)
      .eq("name", "Goblin Warrior")
      .single(),
    "imported goblin",
  );
  expect(goblin).toMatchObject({
    hp: 10,
    ac: 15,
    cr: "1/4",
    xp: 50,
    type: "fey",
    dex_score: 15,
    default_initiative: 2,
  });
  const actions = goblin.actions as { name: string; damage_dice?: string }[];
  expect(actions.map((a) => a.name)).toEqual([
    "Scimitar",
    "Shortbow",
    "Nimble Escape (Bonus Action)",
  ]);
  expect(actions[0]?.damage_dice).toBe("1d6+2");
});
