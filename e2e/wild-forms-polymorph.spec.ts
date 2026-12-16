import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";
import { AppShell } from "./pages/AppShell";
import { admin, must } from "./support/admin";

/**
 * Plan wild-forms-addon R7 (decisions 0066, 0069, 0070): a caster with the
 * spell asks to polymorph another player's character; the DM approves; the
 * target becomes the Beast with its Temporary Hit Points, the caster spends
 * a slot and concentrates; dropping concentration turns the target back. A
 * disguise shows as the real name, marked.
 */

/** Gives the character Polymorph and one level 4 slot, concentrating on nothing. */
async function makeCaster(id: string) {
  const db = admin();
  await db.from("character_spells").delete().eq("character_id", id);
  await db.from("character_spell_slots").delete().eq("character_id", id);
  must(
    await db
      .from("character_spells")
      .insert({ character_id: id, name: "Polymorph", level: 4, concentration: true })
      .select("id")
      .single(),
    "spell",
  );
  must(
    await db
      .from("character_spell_slots")
      .insert({ character_id: id, spell_level: 4, slots_total: 1, slots_expended: 0 })
      .select("id")
      .single(),
    "slot",
  );
  await db.from("characters").update({ concentrating_on: null }).eq("id", id);
}

async function character(id: string) {
  const { data } = await admin()
    .from("characters")
    .select("transformation, hp_temp, concentrating_on")
    .eq("id", id)
    .single<{
      transformation: { kind: string; form: string } | null;
      hp_temp: number;
      concentrating_on: string | null;
    }>();
  return data;
}

async function approve(dm: Page, line: string, caster: string) {
  await dm.goto("/dm/campaigns");
  await dm
    .getByRole("button", { name: /Requests: 1 waiting/ })
    .first()
    .click();
  const requests = dm.getByRole("dialog", { name: "Requests" });
  await expect(requests.getByText(line, { exact: true })).toBeVisible();
  await requests.getByRole("button", { name: `Approve Polymorph for ${caster}` }).click();
  await expect(requests.getByText("Nothing is waiting.")).toBeVisible();
  await dm.keyboard.press("Escape");
}

test("R7: a cast Polymorph, approved, changes the target until concentration ends", async ({
  openAs,
  campaign,
}) => {
  test.setTimeout(120_000);
  const caster = campaign.characters.player1;
  const target = campaign.characters.player2;
  await makeCaster(caster.id);

  const dm = await openAs("dm");
  await dm.goto("/dm/addons");
  const toggle = dm.getByRole("switch", { name: "Wild Forms" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");

  const page = await openAs("player1");
  await page.goto(`/characters/${caster.id}`);
  await new AppShell(page).expectSignedIn();

  await test.step("R7: the caster asks the DM to turn the target into a Giant Toad", async () => {
    const panel = page.getByRole("region", { name: "Polymorph" });
    await panel.getByRole("button", { name: "Cast Polymorph" }).click();
    const dialog = page.getByRole("dialog", { name: "Cast Polymorph" });
    await dialog.getByLabel("Target").selectOption({ label: `${target.name} · level 3` });
    await dialog.getByLabel("Search Beasts").fill("giant");
    // A level 3 target can become a CR 2 Giant Boar, not a CR 5 Giant Crocodile.
    await expect(dialog.getByRole("button", { name: /^Giant Boar/ })).toBeVisible();
    await expect(dialog.getByRole("button", { name: /^Giant Crocodile/ })).toHaveCount(0);
    await dialog.getByRole("button", { name: /^Giant Toad/ }).click();
    await dialog.getByRole("button", { name: "Ask the DM" }).click();
    await expect(
      panel.getByText(`Waiting for the DM: Polymorph on ${target.name} as Giant Toad.`),
    ).toBeVisible();
    expect((await character(target.id))?.transformation).toBeNull();
  });

  await test.step("R7: the DM approves; slot, concentration and form apply together", async () => {
    await approve(
      dm,
      `${caster.name} wants to use Polymorph on ${target.name} as Giant Toad (39 Temporary HP)`,
      caster.name,
    );
    await expect.poll(async () => (await character(target.id))?.hp_temp).toBe(39);
    expect(await character(caster.id)).toMatchObject({ concentrating_on: "Polymorph" });
  });

  const other = await openAs("player2");
  await other.goto(`/characters/${target.id}`);
  const banner = other.getByRole("region", { name: "Polymorphed" });

  await test.step("R7: the target's sheet shows the Beast, with no way out of their own", async () => {
    await expect(banner).toContainText("Polymorphed: Giant Toad");
    await expect(banner.getByRole("button", { name: "Return to normal" })).toHaveCount(0);
  });

  await test.step("R7: the caster drops concentration; the target turns back", async () => {
    await page.reload();
    await page.getByRole("button", { name: "Edit Character" }).click();
    // The select sits under its "Concentrating On" heading, which has no label link.
    const concentration = page
      .getByText("Concentrating On", { exact: true })
      .locator("xpath=../..")
      .getByRole("combobox");
    await expect(concentration).toContainText("Polymorph");
    await concentration.click();
    await page.getByRole("option", { name: "Nothing" }).click();
    await expect.poll(async () => (await character(target.id))?.transformation).toBeNull();
    expect((await character(target.id))?.hp_temp).toBe(0);
    await other.reload();
    await expect(banner).toBeHidden();
  });
});

test("R7: a disguise shows the real name, marked, and changes no numbers", async ({
  openAs,
  campaign,
}) => {
  const hero = campaign.characters.player2;
  const dm = await openAs("dm");
  await dm.goto("/dm/addons");
  const toggle = dm.getByRole("switch", { name: "Wild Forms" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");

  const page = await openAs("player2");
  await page.goto(`/characters/${hero.id}`);
  await new AppShell(page).expectSignedIn();
  const panel = page.getByRole("region", { name: "Disguise" });

  await test.step("R7: the player puts on a disguise; everyone sees it marked", async () => {
    await panel.getByLabel("Name others see").fill("Old Wen");
    await panel.getByRole("button", { name: "Put it on" }).click();
    await expect(panel.getByText("Disguised as Old Wen")).toBeVisible();
    await expect(page.getByRole("heading", { name: hero.name, level: 1 })).toBeVisible();
    await expect(
      page.getByRole("img", { name: "Disguised as Old Wen" }).first(),
    ).toBeVisible();

    await dm.goto(`/dm/characters/${hero.id}`);
    await expect(dm.getByRole("heading", { name: hero.name, level: 1 })).toBeVisible();
    await expect(dm.getByText("Disguised as Old Wen").first()).toBeVisible();
  });

  await test.step("R7: dropping it brings the portrait back", async () => {
    await panel.getByRole("button", { name: "Drop the disguise" }).click();
    await expect(panel.getByLabel("Name others see")).toBeVisible();
    await expect.poll(async () => (await character(hero.id))?.transformation).toBeNull();
  });
});
