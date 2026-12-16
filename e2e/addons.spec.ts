import { test, expect } from "./fixtures";
import { admin } from "./support/admin";

/**
 * The add-on base (stage 2: R3–R7; decisions 0050, 0052). The DM switches
 * the test add-on on from the gallery; its mechanics appear, players are
 * told, and its panels show up. Off hides it; on again restores it.
 */

test("R3, R4, R5: the DM switches the example on, tunes it, then off and on again", async ({
  campaign,
  openAs,
}) => {
  const dm = await openAs("dm");
  await dm.goto("/dm/addons");
  await expect(dm.getByRole("heading", { name: "Add-ons", level: 1 })).toBeVisible();
  const soon = dm.getByRole("article", { name: "Crimson Thirst" });
  await expect(soon.getByText("Coming soon")).toBeVisible();
  await expect(soon.getByRole("switch")).toHaveCount(0);

  const example = dm.getByRole("switch", { name: "Example" });
  await example.click();
  await expect(example).toHaveAttribute("aria-checked", "true");

  await dm.goto("/dm/mechanics");
  await expect(dm.getByText("Focus", { exact: true })).toBeVisible();
  await expect(dm.getByText("From Example").first()).toBeVisible();
  await expect(dm.getByRole("button", { name: "Delete Focus" })).toHaveCount(0);

  await dm.goto("/dm/addons");
  await dm.getByRole("switch", { name: "Example" }).click();
  await expect(dm.getByRole("switch", { name: "Example" })).toHaveAttribute(
    "aria-checked",
    "false",
  );
  const { data: hidden } = await admin()
    .from("campaign_meters")
    .select("enabled")
    .eq("campaign_id", campaign.id)
    .eq("addon_id", "example");
  expect(hidden).toEqual([{ enabled: false }]);

  await dm.getByRole("switch", { name: "Example" }).click();
  await expect(dm.getByRole("switch", { name: "Example" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  const { data: back } = await admin()
    .from("campaign_meters")
    .select("enabled")
    .eq("campaign_id", campaign.id)
    .eq("addon_id", "example");
  expect(back).toEqual([{ enabled: true }]);
});

test("R4, R6, R7: a player is told, sees the add-on in play, and uses its sheet panel", async ({
  campaign,
  openAs,
}) => {
  const dm = await openAs("dm");
  await dm.goto("/dm/addons");
  await dm.getByRole("switch", { name: "Example" }).click();
  await expect(dm.getByRole("switch", { name: "Example" })).toHaveAttribute(
    "aria-checked",
    "true",
  );

  const player = await openAs("player1");
  await player.goto("/campaigns");
  await player.getByRole("button", { name: /^Requests: \d+ waiting$/ }).click();
  await expect(player.getByText("The DM turned on Example.")).toBeVisible();
  await player.getByRole("button", { name: "Got it" }).click();
  await player.keyboard.press("Escape");

  const inPlay = player.getByRole("region", { name: "Add-ons in play" });
  await expect(inPlay.getByRole("article", { name: "Example" })).toBeVisible();
  await expect(inPlay.getByRole("switch")).toHaveCount(0);
  await expect(
    player.getByRole("region", { name: "Example campaign panel" }),
  ).toBeVisible();

  await player.goto(`/characters/${campaign.characters.player1.id}`);
  const panel = player.getByRole("region", { name: "Example panel" });
  await expect(panel.getByText("Example taps: 0")).toBeVisible();
  await panel.getByRole("button", { name: "Tap" }).click();
  await expect(panel.getByText("Example taps: 1")).toBeVisible();
  await player.reload();
  await expect(
    player.getByRole("region", { name: "Example panel" }).getByText("Example taps: 1"),
  ).toBeVisible();
});
