import { test, expect } from "./fixtures";
import { AppShell } from "./pages/AppShell";
import { DmEncountersPage } from "./pages/DmEncountersPage";
import { makeDruid } from "./support/druid";

/**
 * Plan wild-forms-addon R2, R3, R9 (decisions 0056-0058): with Wild Forms on,
 * shape-shifting plays the leaf burst and the form shows on the sheet, the
 * Characters page and the encounter; a player sets a picture for a form.
 * Off again, Wild Shape works by the rules alone.
 */

// A 1x1 PNG: the smallest picture the bucket accepts.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqPhfDwAEhgGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test("R2, R3, R9: Wild Forms shows the form everywhere, with the player's art", async ({
  openAs,
  campaign,
}) => {
  test.setTimeout(90_000);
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
  const panel = page.getByRole("region", { name: "Form art" });
  const banner = page.getByRole("region", { name: "Shape-shifted" });

  await test.step("R3: known forms start with their group's icon", async () => {
    await expect(panel.getByRole("listitem")).toHaveCount(2);
    await expect(panel).toContainText("Canine icon");
    await expect(panel).toContainText("Rodent icon");
  });

  await test.step("R2, R3: shape-shifting shows the form, named, and says so", async () => {
    await page.getByRole("button", { name: "Shape-shift into Wolf" }).click();
    await expect(banner).toBeVisible();
    const face = page.locator("[data-form='wolf']").getByRole("img", { name: "Wolf" });
    await expect(face).toHaveAttribute("data-group", "Canine");
    await expect(
      page.getByRole("status").filter({ hasText: "Now a Wolf" }),
    ).toBeAttached();
    // The scene ends on its own.
    await expect(page.locator("[data-scene]")).toHaveCount(0);
  });

  await test.step("R3: the player's picture replaces the icon", async () => {
    // The panel shows the picture before its save lands; wait for the save
    // so the reload below reads it.
    const saved = page.waitForResponse(
      (r) =>
        r.url().includes("/character_addon_data") && r.request().method() !== "GET",
    );
    await panel.getByLabel("Set picture for Wolf").setInputFiles({
      name: "wolf.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await expect(panel).toContainText("Your picture");
    await saved;
    await page.reload();
    const face = page.locator("[data-form='wolf']").getByRole("img", { name: "Wolf" });
    await expect(face).toHaveAttribute("src", /character-portraits/);
  });

  await test.step("R2: the Characters page shows the form", async () => {
    await page.goto("/characters");
    await expect(
      page.locator("[data-form='wolf']").getByRole("img", { name: "Wolf" }),
    ).toBeVisible();
  });

  await test.step("R2: returning says so and shows the portrait again", async () => {
    await page.goto(`/characters/${druid.id}`);
    await banner.getByRole("button", { name: "Return to normal" }).click();
    await expect(banner).toBeHidden();
    await expect(
      page.getByRole("status").filter({ hasText: "Back to normal" }),
    ).toBeAttached();
    await expect(page.locator("[data-form]")).toHaveCount(0);
  });

  await test.step("Constraint: off again, Wild Shape works by the rules alone", async () => {
    await dm.goto("/dm/addons");
    // The switch draws before the campaign's add-ons load; click it once it
    // shows Wild Forms on.
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await page.reload();
    await expect(panel).toBeHidden();
    await page.getByRole("button", { name: "Shape-shift into Wolf" }).click();
    await expect(banner).toContainText("Shape-shifted: Wolf");
    await expect(page.locator("[data-form]")).toHaveCount(0);
  });

  await test.step("R2: on again, the encounter shows the form with its art", async () => {
    await dm.getByRole("switch", { name: "Wild Forms" }).click();
    await expect(dm.getByRole("switch", { name: "Wild Forms" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    const list = new DmEncountersPage(dm);
    await list.goto();
    await list.runTemplate("Goblin Ambush");
    // Desktop lists combatant cards; phones and tablets a filmstrip. Both
    // draw the Druid's picture through the portrait slot.
    await expect(
      dm.locator("[data-form='wolf']").getByRole("img", { name: "Wolf" }).first(),
    ).toHaveAttribute("src", /character-portraits/);
  });
});
