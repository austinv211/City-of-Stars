import { test, expect } from "./fixtures";
import { AppShell } from "./pages/AppShell";
import { admin, must } from "./support/admin";
import { USERS } from "./support/users";

/**
 * Plan dm-powers-on-dm-routes (decision 0093): a DM who also plays a
 * character sees only a player's controls on its player page, keeps the
 * DM's in the DM view, and answers rolls asked of it in the pop-up.
 */
test("R1, R2: a DM's own character is played from player pages, run from the DM view", async ({
  openAs,
  campaign,
}) => {
  test.setTimeout(150_000);
  const mine = campaign.characters.player2;
  const db = admin();
  must(
    await db
      .from("campaign_members")
      .insert({ campaign_id: campaign.id, user_id: USERS.dm.id, role: "player" })
      .select("id"),
    "dm plays",
  );
  must(
    await db
      .from("characters")
      .update({ owner_id: USERS.dm.id })
      .eq("id", mine.id)
      .select("id"),
    "dm owns",
  );

  const dm = await openAs("dm");
  await dm.goto("/dm/addons");
  const toggle = dm.getByRole("switch", { name: "Crimson Thirst" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");

  await test.step("R1: the DM view of the character can turn it", async () => {
    await dm.goto(`/dm/characters/${mine.id}`);
    await new AppShell(dm).expectSignedIn();
    await expect(
      dm
        .getByRole("region", { name: "Vampire" })
        .getByRole("button", { name: "Turn into a vampire" }),
    ).toBeVisible();
  });

  await test.step("R1: its player page doesn't", async () => {
    await dm.goto(`/characters/${mine.id}`);
    await new AppShell(dm).expectSignedIn();
    await expect(dm.getByRole("heading", { name: mine.name })).toBeVisible();
    await expect(dm.getByRole("button", { name: "Turn into a vampire" })).toHaveCount(
      0,
    );
  });

  await test.step("R2: a roll the DM asks of their own character pops up for them", async () => {
    await dm.goto("/dm/campaigns");
    await dm.getByRole("button", { name: "Request a roll" }).click();
    const ask = dm.getByRole("dialog", { name: "Request a roll" });
    await ask.getByRole("radio", { name: "Chosen characters" }).click();
    await ask.getByRole("checkbox", { name: mine.name }).click();
    await ask.getByRole("button", { name: "Ask for the roll" }).click();
    await expect(ask).toBeHidden();
    await dm.goto(`/characters/${mine.id}`);
    const popup = dm.getByRole("dialog", { name: `Roll for ${mine.name}` });
    await expect(popup).toBeVisible();
    await popup.getByRole("button", { name: "Table dice" }).click();
    await popup.getByLabel("What the d20 shows").fill("12");
    await popup.getByRole("button", { name: "Send" }).click();
    await expect(popup.getByText(/^You rolled \d+/)).toBeVisible();
  });
});
