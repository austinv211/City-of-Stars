import { test, expect } from "./fixtures";

/**
 * DM roll requests (R20–R23; decision 0042). The DM asks, players answer
 * in a pop-up on whatever page they're on (decision 0091), and the DM
 * watches the answers arrive with pass or fail.
 */

test("R20–R23: the DM asks everyone for a save; players answer, the DM sees pass or fail", async ({
  campaign,
  openAs,
}) => {
  const dm = await openAs("dm");
  await dm.goto("/dm/campaigns");
  await dm.getByRole("button", { name: "Request a roll" }).click();
  const ask = dm.getByRole("dialog", { name: "Request a roll" });
  await ask.getByRole("radio", { name: "Saving throw" }).click();
  await ask.getByLabel("Ability").selectOption("wisdom");
  await ask.getByLabel("DC (optional)").fill("10");
  await ask.getByLabel("Message (optional)").fill("The whispers grow louder.");
  await ask.getByRole("button", { name: "Ask for the roll" }).click();
  await expect(ask).toBeHidden();
  const results = dm.getByRole("list", { name: "Wisdom saving throw, DC 10" });
  await expect(results.getByText("Waiting")).toHaveCount(2);

  // R21, 0091: on the campaigns page the pop-up opens on its own; Later
  // leaves a banner that brings it back.
  const player = await openAs("player1");
  const name = campaign.characters.player1.name;
  await player.goto("/campaigns");
  const popup = player.getByRole("dialog", { name: `Roll for ${name}` });
  await expect(popup).toBeVisible();
  await popup.getByRole("button", { name: "Later" }).click();
  await expect(popup).toBeHidden();
  await expect(
    player.getByText(`The DM is waiting on ${name}'s Wisdom saving throw.`),
  ).toBeVisible();
  await player.getByRole("button", { name: "Answer", exact: true }).click();
  const prompt = popup.getByRole("region", {
    name: "The DM asks for a Wisdom saving throw",
  });
  await expect(prompt.getByText("“The whispers grow louder.”")).toBeVisible();
  await prompt.getByRole("button", { name: "Table dice" }).click();
  await prompt.getByLabel("What the d20 shows").fill("20");
  await prompt.getByRole("button", { name: "Send" }).click();

  // R23: the DC is hidden, so the player sees only the total.
  await expect(
    prompt.getByText(/^You rolled \d+ with table dice\. The DM has it\.$/),
  ).toBeVisible();
  await expect(prompt.getByText(/Pass|Fail/)).toHaveCount(0);

  // R23: the DM sees the answer live, judged against the DC, and who's left.
  const row = results.getByRole("listitem").filter({ hasText: name });
  await expect(row).toContainText(/\d+ · table dice · Pass/);
  await expect(results.getByText("Waiting")).toHaveCount(1);
  await dm.getByRole("button", { name: "Close Wisdom saving throw" }).click();
  await expect(results).toBeHidden();
});

test("R23: with the DC shown, a player sees pass or fail; an app roll is marked as such", async ({
  campaign,
  openAs,
}) => {
  const dm = await openAs("dm");
  await dm.goto("/dm/campaigns");
  await dm.getByRole("button", { name: "Request a roll" }).click();
  const ask = dm.getByRole("dialog", { name: "Request a roll" });
  await ask.getByRole("radio", { name: "Chosen characters" }).click();
  await ask.getByRole("checkbox", { name: campaign.characters.player1.name }).click();
  await ask.getByRole("radio", { name: "Skill" }).click();
  await ask.getByLabel("Skill").selectOption("Perception");
  await ask.getByLabel("DC (optional)").fill("40");
  await ask.getByRole("switch", { name: "Show DC to players" }).click();
  await ask.getByRole("button", { name: "Ask for the roll" }).click();

  const player = await openAs("player1");
  await player.goto("/characters");
  const prompt = player
    .getByRole("dialog", { name: `Roll for ${campaign.characters.player1.name}` })
    .getByRole("region", { name: "The DM asks for a Perception check" });
  await expect(prompt.getByText("DC 40")).toBeVisible();
  await prompt.getByRole("button", { name: /^Roll [+-]\d+$/ }).click();
  await expect(prompt.getByText(/^You rolled \d+ · Fail$/)).toBeVisible();

  const results = dm.getByRole("list", { name: "Perception check, DC 40" });
  await expect(results).toContainText(/\d+ · in app · Fail/);
});
