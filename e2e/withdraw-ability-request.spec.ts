import { test, expect } from "./fixtures";
import { admin, must } from "./support/admin";

/**
 * Plan withdraw-ability-request (R1, R3; #60, decision 0097): a player takes
 * back a request still waiting on the DM, and it leaves the DM's inbox live.
 */

test("R1, R3: a player withdraws a waiting request and the DM's inbox empties", async ({
  campaign,
  openAs,
}) => {
  must(
    await admin()
      .from("campaign_abilities")
      .insert({ campaign_id: campaign.id, name: "Jump-Cut", who: "approval" })
      .select("id")
      .single(),
    "ability",
  );
  const player = await openAs("player1");
  await player.goto(`/characters/${campaign.characters.player1.id}`);
  await player.getByRole("button", { name: "Use Jump-Cut" }).click();
  await player
    .getByRole("dialog", { name: "Jump-Cut" })
    .getByRole("button", { name: "Ask the DM" })
    .click();
  await expect(player.getByText("Waiting for the DM")).toBeVisible();

  const dm = await openAs("dm");
  await dm.goto("/dm/campaigns");
  const inbox = dm.getByRole("button", { name: /Requests: 1 waiting/ }).first();
  await expect(inbox).toBeVisible();

  await player.getByRole("button", { name: "Withdraw the Jump-Cut request" }).click();
  await expect(player.getByText("Waiting for the DM")).toBeHidden();
  await expect(player.getByRole("button", { name: "Use Jump-Cut" })).toBeVisible();
  await expect(inbox).toBeHidden();
});
