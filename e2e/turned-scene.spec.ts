import { test, expect } from "./fixtures";
import { AppShell } from "./pages/AppShell";

/**
 * Plan turned-cured-scenes (decision 0094): the DM turns and cures a
 * character, and the player's open sheet plays each scene live.
 */
test("R1, R2, R3: the player's open sheet plays the turning and the cure", async ({
  openAs,
  campaign,
}, testInfo) => {
  test.setTimeout(150_000);
  const hero = campaign.characters.player1;
  const dm = await openAs("dm");
  await dm.goto("/dm/addons");
  const toggle = dm.getByRole("switch", { name: "Crimson Thirst" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await dm.goto(`/dm/characters/${hero.id}`);
  const dmPanel = dm.getByRole("region", { name: "Vampire" });
  await expect(
    dmPanel.getByRole("button", { name: "Turn into a vampire" }),
  ).toBeVisible();

  const page = await openAs("player1");
  await page.goto(`/characters/${hero.id}`);
  await new AppShell(page).expectSignedIn();
  await expect(page.getByRole("heading", { name: hero.name })).toBeVisible();
  const turned = page.locator("[data-scene=turned]");
  const cured = page.locator("[data-scene=cured]");
  // Opening the sheet plays nothing (R4).
  await expect(turned).toHaveCount(0);

  await test.step("R1: turned, the player's portrait drains to crimson", async () => {
    await dmPanel.getByRole("button", { name: "Turn into a vampire" }).click();
    await expect(turned).toBeVisible();
    await expect(page.getByText("Turned", { exact: true })).toBeVisible();
    await page.waitForTimeout(900);
    await page.screenshot({ path: testInfo.outputPath("turned.png") });
    await expect(turned).toHaveCount(0);
  });

  await test.step("R2: the vampire's portrait keeps its cast", async () => {
    await expect(page.locator("[data-vampire-cast]").first()).toBeAttached();
    await page.screenshot({ path: testInfo.outputPath("vampire.png") });
  });

  await test.step("R3: cured, dawn washes it back", async () => {
    await dmPanel.getByRole("button", { name: `Cure ${hero.name}` }).click();
    await expect(cured).toBeVisible();
    await page.waitForTimeout(900);
    await page.screenshot({ path: testInfo.outputPath("cured.png") });
    await expect(cured).toHaveCount(0);
    await expect(page.locator("[data-vampire-cast]")).toHaveCount(0);
  });
});
