import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
import { AppShell } from "./pages/AppShell";
import { DmEncountersPage } from "./pages/DmEncountersPage";
import { EncounterPage } from "./pages/EncounterPage";
import { makeDruid, setCharacter, setEvolution } from "./support/druid";

/**
 * Plan wild-forms-addon R5, R6 (decisions 0059-0061): Evolution fills as
 * encounters end in Wild Shape; the DM unlocks ultimate forms; with Evolution
 * full the player asks for one, the DM approves, and the form applies with
 * its crest while Evolution empties. A hybrid keeps the portrait and lists
 * its limbs.
 */

async function approve(dm: Page, characterName: string, form: string) {
  await dm.goto("/dm/campaigns");
  await dm
    .getByRole("button", { name: /Requests: 1 waiting/ })
    .first()
    .click();
  const requests = dm.getByRole("dialog", { name: "Requests" });
  await expect(
    // Exact, so a lower-case key in place of the form's name fails.
    requests.getByText(`${characterName} wants to use Ultimate form as ${form}`, {
      exact: true,
    }),
  ).toBeVisible();
  await requests
    .getByRole("button", { name: `Approve Ultimate form for ${characterName}` })
    .click();
  await expect(requests.getByText("Nothing is waiting.")).toBeVisible();
  await dm.keyboard.press("Escape");
}

test("R5, R6: Evolution fills, the DM unlocks and approves, the form applies", async ({
  openAs,
  campaign,
}) => {
  test.setTimeout(120_000);
  const druid = campaign.characters.player1;
  await makeDruid(druid.id);

  const dm = await openAs("dm");
  await dm.goto("/dm/addons");
  const toggle = dm.getByRole("switch", { name: "Wild Forms" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");

  const page = await openAs("player1");
  await page.goto(`/characters/${druid.id}`);
  await new AppShell(page).expectSignedIn();
  const evolution = page.getByRole("meter", { name: "Evolution" });
  const panel = page.getByRole("region", { name: "Ultimate forms" });
  const banner = page.getByRole("region", { name: "Ultimate form", exact: true });

  await test.step("R5: an encounter that ends in Wild Shape adds one", async () => {
    await setEvolution(campaign.id, druid.id, 9);
    await setCharacter(druid.id, {
      transformation: { kind: "wild_shape", form: "wolf", started_at: "", by: null },
    });
    await expect(evolution).toHaveAttribute("aria-valuenow", "9");
    const list = new DmEncountersPage(dm);
    await list.goto();
    await list.runTemplate("Goblin Ambush");
    await new EncounterPage(dm).endEncounter();
    // The point lands with the encounter's end; reading it fresh keeps this
    // about R5, not realtime delivery (covered by the mechanics specs).
    await expect(async () => {
      await page.reload();
      await expect(evolution).toHaveAttribute("aria-valuenow", "10", {
        timeout: 2_000,
      });
    }).toPass();
    await setCharacter(druid.id, { transformation: null });
  });

  await test.step("R6, sheet-addon-polish R3: nothing unlocked, Evolution shows but no forms", async () => {
    await expect(panel.getByRole("meter", { name: "Evolution" })).toBeVisible();
    await expect(panel.getByRole("button", { name: /^Become/ })).toHaveCount(0);
  });

  await test.step("R6: the DM unlocks the Owlbear and the spider", async () => {
    await dm.goto(`/dm/characters/${druid.id}`);
    const dmPanel = dm.getByRole("region", { name: "Ultimate forms" });
    await dmPanel.getByRole("checkbox", { name: "Unlock Owlbear" }).click();
    await expect(
      dmPanel.getByRole("checkbox", { name: "Unlock Owlbear" }),
    ).toBeChecked();
    await dmPanel.getByRole("checkbox", { name: "Unlock Giant spider hybrid" }).click();
    await expect(
      dmPanel.getByRole("checkbox", { name: "Unlock Giant spider hybrid" }),
    ).toBeChecked();
  });

  await test.step("R6: the player asks, and waits for the DM", async () => {
    await page.reload();
    await panel.getByRole("button", { name: "Become Owlbear" }).click();
    await expect(
      panel.getByText("Waiting for the DM to approve Owlbear."),
    ).toBeVisible();
    await expect(panel.getByRole("button", { name: "Become Owlbear" })).toBeDisabled();
  });

  await test.step("R6: approved, the form applies with its crest; Evolution empties", async () => {
    await approve(dm, druid.name, "Owlbear");
    await expect(banner).toContainText("Ultimate form: Owlbear");
    await expect(
      page.locator("[data-form='owlbear']").getByRole("img", { name: "Owlbear" }),
    ).toHaveAttribute("data-crest", "owlbear");
    await expect(evolution).toHaveAttribute("aria-valuenow", "0");
  });

  await test.step("R6: it ends like Wild Shape", async () => {
    await page
      .getByRole("region", { name: "Ultimate form" })
      .getByRole("button", { name: "Return to normal" })
      .click();
    await expect(page.locator("[data-form]")).toHaveCount(0);
  });

  await test.step("R6: a hybrid keeps the portrait and lists its limbs", async () => {
    await setEvolution(campaign.id, druid.id, 10);
    await panel.getByRole("button", { name: "Become Giant Spider hybrid" }).click();
    await approve(dm, druid.name, "Giant Spider hybrid");
    await expect(banner).toContainText("Ultimate form: Giant Spider hybrid");
    await expect(
      page.getByRole("img", { name: "Giant Spider hybrid" }),
    ).toHaveAttribute("data-sigil", "Spider");
    const limbs = page.getByRole("region", { name: "Giant spider limbs" });
    await expect(limbs).toContainText("Spider Climb");
    await expect(limbs).toContainText("Dexterity save");
  });
});
