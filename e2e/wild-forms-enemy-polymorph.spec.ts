import { test, expect } from "./fixtures";
import { AppShell } from "./pages/AppShell";
import { admin } from "./support/admin";

/**
 * Plan polymorph-dm-cast R1, R2 (decision 0092): the DM has an enemy cast
 * Polymorph on a player's character; the player fails the Wisdom save in
 * the roll pop-up and becomes the Beast, with its HP as Temporary HP.
 */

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

test("R1, R2: an enemy's Polymorph, failed in the pop-up, makes the Beast", async ({
  openAs,
  campaign,
}) => {
  test.setTimeout(150_000);
  const hero = campaign.characters.player1;
  await admin()
    .from("characters")
    .update({ transformation: null, hp_temp: 0, concentrating_on: null })
    .eq("id", hero.id);

  const dm = await openAs("dm");
  await dm.goto("/dm/addons");
  const toggle = dm.getByRole("switch", { name: "Wild Forms" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");

  await test.step("R1: on the sheet, the DM picks a Beast and a DC", async () => {
    await dm.goto(`/dm/characters/${hero.id}`);
    const panel = dm.getByRole("region", { name: "Polymorph" });
    await expect(panel.getByRole("button", { name: "Cast Polymorph" })).toHaveCount(0);
    await panel.getByRole("button", { name: "An enemy casts Polymorph" }).click();
    const dialog = dm.getByRole("dialog", { name: `Polymorph ${hero.name}` });
    await dialog.getByLabel("Save DC").fill("30");
    await dialog.getByLabel("Search Beasts").fill("wolf");
    await dialog.getByRole("button", { name: /^Wolf/ }).click();
    await dialog.getByRole("button", { name: "Ask for the save" }).click();
    await expect(dialog).toBeHidden();
    await expect(panel.getByRole("status")).toContainText("Sent.");
  });

  await test.step("R2: the player fails the save in the pop-up and becomes a Wolf", async () => {
    const page = await openAs("player1");
    await page.goto("/campaigns");
    await new AppShell(page).expectSignedIn();
    const popup = page.getByRole("dialog", { name: `Roll for ${hero.name}` });
    await expect(popup.getByText("“An enemy casts Polymorph on you.”")).toBeVisible();
    await popup.getByRole("button", { name: "Table dice" }).click();
    await popup.getByLabel("What the d20 shows").fill("2");
    await popup.getByRole("button", { name: "Send" }).click();
    await expect
      .poll(async () => (await character(hero.id))?.transformation?.form)
      .toBe("wolf");
    expect(await character(hero.id)).toMatchObject({ hp_temp: 11, concentrating_on: null });
  });
});
