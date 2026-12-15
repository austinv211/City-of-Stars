import { test, expect, type TestCampaign } from "./fixtures";
import { admin, must } from "./support/admin";

/**
 * Campaign mechanics (R1, R2, R6, R7, R11; decisions 0026, 0035, 0036).
 * The DM builds meters, abilities and triggers; players use abilities with
 * the DM's approval, and changes show live without reloading.
 */

async function voidLike(campaign: TestCampaign) {
  const will = must(
    await admin()
      .from("campaign_meters")
      .insert({
        campaign_id: campaign.id,
        scope: "character",
        name: "Will of the Void",
        color: "indigo",
        min_value: 0,
        max_value: 5,
        start_value: 0,
      })
      .select("id")
      .single(),
    "meter",
  );
  const power = must(
    await admin()
      .from("campaign_abilities")
      .insert({
        campaign_id: campaign.id,
        name: "Jump-Cut",
        description: "Teleport to another location via a jump-cut.",
        cost_meter_id: will.id,
        cost_amount: 2,
        who: "approval",
        slot: "bonus",
      })
      .select("id")
      .single(),
    "ability",
  );
  return { will: will.id, power: power.id };
}

test("R1, R5: a DM starts from the example and reads its triggers back as sentences", async ({
  openAs,
}) => {
  const dm = await openAs("dm");
  await dm.goto("/dm/mechanics");
  await expect(dm.getByRole("heading", { name: "Build your campaign's own rules" })).toBeVisible();
  await dm.getByRole("button", { name: "Add this example" }).click();
  await expect(dm.getByText("Doom Clock", { exact: true })).toBeVisible();
  await expect(dm.getByText("When a long rest ends, add 1 to Doom Clock.")).toBeVisible();
  await expect(
    dm.getByText('When Doom Clock reaches 6, tell the DM "The ritual completes."'),
  ).toBeVisible();
});

test("R7: a player asks to use a power, the DM approves from the badge, and the cost lands live", async ({
  campaign,
  openAs,
}) => {
  await voidLike(campaign);
  const player = await openAs("player1");
  await player.goto(`/characters/${campaign.characters.player1.id}`);
  const will = player.getByRole("meter", { name: "Will of the Void" });
  await expect(will).toHaveAttribute("aria-valuenow", "0");

  await player.getByRole("button", { name: "Use Jump-Cut" }).click();
  const ask = player.getByRole("dialog", { name: "Jump-Cut" });
  await expect(ask.getByText("Will of the Void 0 → 2")).toBeVisible();
  await ask.getByRole("button", { name: "Ask the DM" }).click();
  await expect(player.getByText("Waiting for the DM")).toBeVisible();

  const dm = await openAs("dm");
  await dm.goto("/dm/campaigns");
  await dm.getByRole("button", { name: /Requests: 1 waiting/ }).first().click();
  const requests = dm.getByRole("dialog", { name: "Requests" });
  await requests
    .getByRole("button", { name: `Approve Jump-Cut for ${campaign.characters.player1.name}` })
    .click();
  await expect(requests.getByText("Nothing is waiting.")).toBeVisible();

  await expect(will).toHaveAttribute("aria-valuenow", "2");
  await expect(player.getByText("Waiting for the DM")).toBeHidden();
});

test("R6: turning an ability off hides it from the player without a reload", async ({
  campaign,
  openAs,
}) => {
  await voidLike(campaign);
  const player = await openAs("player1");
  await player.goto(`/characters/${campaign.characters.player1.id}`);
  await expect(player.getByRole("button", { name: "Use Jump-Cut" })).toBeVisible();

  const dm = await openAs("dm");
  await dm.goto("/dm/mechanics");
  await dm.getByRole("switch", { name: "Show Jump-Cut to players" }).click();
  await expect(dm.getByRole("switch", { name: "Show Jump-Cut to players" })).toHaveAttribute(
    "aria-checked",
    "false",
  );

  await expect(player.getByRole("button", { name: "Use Jump-Cut" })).toBeHidden();
});

test("R11: a campaign without mechanics shows no Void anywhere", async ({ campaign, openAs }) => {
  const player = await openAs("player1");
  await player.goto(`/characters/${campaign.characters.player1.id}`);
  await expect(player.getByRole("heading", { name: campaign.characters.player1.name })).toBeVisible();
  await expect(player.getByText(/Will of the Void/)).toHaveCount(0);
  await expect(player.getByRole("meter")).toHaveCount(0);

  await player.goto("/campaigns");
  await player.getByRole("tab", { name: "Party Stats" }).click();
  await expect(player.getByText("Campaign Combat Log")).toBeVisible();
  await expect(player.getByText(/Void Alignment|Will of the Void/)).toHaveCount(0);
});
