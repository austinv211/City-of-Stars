import { test, expect } from "./fixtures";
import { AppShell } from "./pages/AppShell";

/**
 * Plan wild-forms-addon R8 (decisions 0065, 0068): a player picks a rest
 * scene on their sheet; when they rest, it plays on their portrait and on
 * the DM's screen at the same time.
 */
test("R8: a rest plays the picked scene on every screen", async ({ openAs, campaign }) => {
  test.setTimeout(90_000);
  const hero = campaign.characters.player1;

  const dm = await openAs("dm");
  await dm.goto("/dm/addons");
  const toggle = dm.getByRole("switch", { name: "Wild Forms" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");

  const page = await openAs("player1");
  await page.goto(`/characters/${hero.id}`);
  await new AppShell(page).expectSignedIn();

  await test.step("R8: the player picks a scene; it stays picked", async () => {
    const picker = page.getByRole("group", { name: "Rest scene" });
    await expect(picker.getByRole("button", { name: /By the campfire/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const saved = page.waitForResponse(
      (r) => r.url().includes("character_addon_data") && r.request().method() !== "GET",
    );
    await picker.getByRole("button", { name: /Curled up like a cat/ }).click();
    await saved;
    await page.reload();
    await expect(picker.getByRole("button", { name: /Curled up like a cat/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  await dm.goto(`/dm/characters/${hero.id}`);
  await expect(dm.getByRole("group", { name: "Rest scene" })).toBeVisible();

  await test.step("R8: a Long Rest plays it at night, here and on the DM's screen", async () => {
    await page.getByRole("button", { name: "Long Rest" }).click();
    const mine = page.locator("[data-rest='cat']").first();
    await expect(mine).toHaveAttribute("data-rest-kind", "long");
    await expect(page.getByText("Long rest, curled up like a cat.")).toBeAttached();
    await expect(dm.locator("[data-rest='cat']").first()).toBeAttached();
    await expect(mine).toBeHidden({ timeout: 6_000 });
  });
});
