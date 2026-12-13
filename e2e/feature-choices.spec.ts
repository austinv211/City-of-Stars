import { test, expect } from "./fixtures";
import { admin, must } from "./support/admin";
import { AppShell } from "./pages/AppShell";
import { settlePrompt } from "./pages/choices";

/**
 * Plan feature-choices: a feature's choice is picked in its own row (R1),
 * changing it swaps what it gave (R2, decision 0016), and the pinned bar
 * keeps Save in reach and asks before leaving unsaved picks (R10, 0017).
 */

const STYLE = "class:fighter/fighting-style";

async function storedStyle(id: string) {
  const row = must(
    await admin()
      .from("characters")
      .select("build, character_features(name)")
      .eq("id", id)
      .single(),
    "character",
  );
  const build = row.build as { decisions: Record<string, string[]> } | null;
  return {
    style: build?.decisions[STYLE]?.[0],
    features: row.character_features.map((f) => f.name),
  };
}

test("R1, R2, R10: the Fighting Style row changes the pick, and Done Editing asks to save it", async ({
  openAs,
  campaign,
}) => {
  const fighter = campaign.characters.player1;
  const page = await openAs("player1");
  await page.goto(`/characters/${fighter.id}`);
  await new AppShell(page).expectSignedIn();
  await settlePrompt(page);

  const before = await storedStyle(fighter.id);
  const [next, nextKey, old] =
    before.style === "archery"
      ? ["Defense", "defense", "Archery"]
      : ["Archery", "archery", undefined];
  if (old) expect(before.features).toContain(old);

  await page.getByRole("button", { name: "Edit Character" }).click();
  const row = page.locator('[data-feature="Fighting Style"]');
  await row.getByRole("button", { name: /^Change / }).click();
  await row.getByRole("radio", { name: new RegExp(`^${next}`) }).click();

  const bar = page.getByRole("region", { name: "Editing" });
  await expect(bar).toContainText("1 unsaved pick");
  if (test.info().project.name === "phone") {
    // Follow-ups R6: one line of 44px buttons fits Save, Discard, Changes and Done.
    expect((await bar.boundingBox())?.height).toBeLessThan(70);
  }
  await bar.getByRole("button", { name: "Changes" }).click();
  await expect(bar.getByRole("list", { name: "What saving changes" })).toContainText(
    next,
  );

  await bar.getByRole("button", { name: "Done Editing" }).click();
  const dialog = page.getByRole("dialog", { name: "Unsaved picks" });
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(bar).toContainText("Your sheet");
  await expect(page.getByRole("button", { name: "Edit Character" })).toBeVisible();

  const after = await storedStyle(fighter.id);
  expect(after.style).toBe(nextKey);
  expect(after.features).toContain(next);
  if (old) expect(after.features).not.toContain(old);
});

test("R10, follow-ups R5/R6: on a phone the bar stays on screen, from starting an edit to Done", async ({
  openAs,
  campaign,
}, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "the bottom bar is the phone layout");
  const fighter = campaign.characters.player1;
  const page = await openAs("player1");
  await page.goto(`/characters/${fighter.id}`);
  await new AppShell(page).expectSignedIn();

  // Edit is reachable without scrolling back up (decision 0024).
  const bar = page.getByRole("region", { name: "Editing" });
  await page.getByText("Personality Traits", { exact: true }).scrollIntoViewIfNeeded();
  await expect(bar.getByRole("button", { name: "Edit Character" })).toBeInViewport();
  await bar.getByRole("button", { name: "Edit Character" }).click();

  await expect(bar).toBeInViewport();
  await page.getByText("Class Features & Traits").scrollIntoViewIfNeeded();
  await expect(bar).toBeInViewport();
  await expect(bar.getByRole("button", { name: "Done Editing" })).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath("phone-edit-bar.png") });
});

test("Follow-ups R7: Back and links ask before leaving unsaved picks", async ({
  openAs,
  campaign,
}) => {
  const fighter = campaign.characters.player1;
  const page = await openAs("player1");
  // Reach the sheet in-app: Back across a full page load leaves the
  // document, which only the browser's own unload prompt can catch.
  await page.goto("/characters");
  await page.getByText(fighter.name).click();
  await expect(page).toHaveURL(new RegExp(`/characters/${fighter.id}$`));
  await new AppShell(page).expectSignedIn();
  await settlePrompt(page);

  await page.getByRole("button", { name: "Edit Character" }).click();
  const row = page.locator('[data-feature="Fighting Style"]');
  await row.getByRole("button", { name: /^Change / }).click();
  await row
    .locator("[data-option][aria-checked=false]:not([disabled])")
    .first()
    .click();
  const sheetUrl = page.url();
  const dialog = page.getByRole("dialog", { name: "Unsaved picks" });

  // Back is held and asks (decision 0023); staying keeps the sheet and the pick.
  await page.goBack();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Keep editing" }).click();
  await expect(dialog).toBeHidden();
  expect(page.url()).toBe(sheetUrl);
  await expect(page.getByRole("region", { name: "Editing" })).toContainText(
    "1 unsaved pick",
  );

  // An in-app link asks too; discarding finishes the navigation.
  await page.getByRole("link", { name: "Characters" }).first().click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Discard" }).click();
  await expect(page).toHaveURL(/\/characters$/);
});
