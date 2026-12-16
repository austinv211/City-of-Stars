import { test, expect } from "./fixtures";
import { AppShell } from "./pages/AppShell";
import { makeDruid, setEvolution } from "./support/druid";

/**
 * Plan wild-forms-addon R4 (decisions 0062-0064): the DM makes campaign
 * forms on the Add-ons page and grants them to Druids. A granted form is
 * known on top of the Druid's picks; a custom ultimate form is offered like
 * a preset; a preset the DM hides isn't.
 */
test("R4: the DM makes and grants forms; the Druid takes them", async ({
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
  const forms = dm.getByRole("region", { name: "Campaign forms" });
  const grant = new RegExp(druid.name);

  await test.step("R4: the DM starts from the Elk, edits it and grants it", async () => {
    await forms.getByRole("button", { name: "New form" }).click();
    const dialog = dm.getByRole("dialog", { name: "New form" });
    await dialog.getByLabel("Starts from").selectOption("elk");
    await expect(dialog.getByLabel("HP")).toHaveValue("11");
    await dialog.getByLabel("Name", { exact: true }).fill("Moonlit Stag");
    await dialog.getByLabel("AC").fill("12");
    await dialog.getByLabel("Fly").fill("30");
    await dialog.getByRole("checkbox", { name: grant }).click();
    // R4: breaking a limit warns but saves (decision 0062).
    await expect(
      dialog.getByText(/Druids can only fly in Wild Shape from level 8/),
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Save form" }).click();
    await expect(dialog).toBeHidden();
    await expect(forms.getByText(`From Elk · CR 1/4 · ${druid.name}`)).toBeVisible();
  });

  const page = await openAs("player1");
  await page.goto(`/characters/${druid.id}`);
  await new AppShell(page).expectSignedIn();

  await test.step("R4: the Druid knows it on top of their picks and takes it", async () => {
    await expect(
      page.getByRole("button", { name: "Shape-shift into Wolf" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Shape-shift into Moonlit Stag" }).click();
    const banner = page.getByRole("region", { name: "Shape-shifted" });
    await expect(banner).toContainText("Shape-shifted: Moonlit Stag");
    await banner.getByRole("button", { name: "Return to normal" }).click();
    await expect(banner).toBeHidden();
  });

  await test.step("R4: the DM makes an ultimate form and hides a preset", async () => {
    await dm.goto(`/dm/characters/${druid.id}`);
    const dmPanel = dm.getByRole("region", { name: "Ultimate forms" });
    await dmPanel.getByRole("checkbox", { name: "Unlock Owlbear" }).click();
    await expect(
      dmPanel.getByRole("checkbox", { name: "Unlock Owlbear" }),
    ).toBeChecked();

    await dm.goto("/dm/addons");
    await forms.getByRole("button", { name: "New form" }).click();
    const dialog = dm.getByRole("dialog", { name: "New form" });
    await dialog.getByLabel("Name", { exact: true }).fill("Ember Drake");
    await dialog.getByRole("button", { name: "Ultimate, full form" }).click();
    await dialog.getByLabel("CR").fill("3");
    await dialog.getByRole("checkbox", { name: grant }).click();
    await dialog.getByRole("button", { name: "Save form" }).click();
    await expect(dialog).toBeHidden();
    await forms.getByRole("checkbox", { name: "Offer Owlbear" }).click();
    await expect(
      forms.getByRole("checkbox", { name: "Offer Owlbear" }),
    ).not.toBeChecked();
  });

  await test.step("R4: the Druid is offered the custom form, not the hidden one", async () => {
    await setEvolution(campaign.id, druid.id, 10);
    await page.reload();
    const panel = page.getByRole("region", { name: "Ultimate forms" });
    await expect(
      panel.getByRole("button", { name: "Become Ember Drake" }),
    ).toBeEnabled();
    await expect(panel.getByRole("button", { name: "Become Owlbear" })).toHaveCount(0);
  });
});
