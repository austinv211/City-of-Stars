import { test, expect } from "./fixtures";
import { admin, must } from "./support/admin";
import { USERS } from "./support/users";

/**
 * Making a campaign and changing its money (R17–R19, decision 0040). The
 * campaign and its currency are saved together; changing money later
 * converts every wallet at once.
 */

test("R17, R18: a DM makes a Dollars campaign in two steps and sees what to do next", async ({
  openAs,
}) => {
  const name = `Neon Precinct ${String(Date.now())}`;
  const page = await openAs("dm");
  await page.goto("/dm/campaigns");

  await page.getByRole("button", { name: "New Campaign" }).click();
  const dialog = page.getByRole("dialog", { name: "New campaign" });
  // Enter moves on; it never creates from the first step.
  await dialog.getByLabel("Name").fill(name);
  await dialog.getByLabel("Name").press("Enter");
  await expect(dialog.getByRole("radiogroup", { name: "Money" })).toBeVisible();
  await dialog.getByRole("radio", { name: /Dollars/ }).click();
  await expect(dialog.getByText("$15,500")).toBeVisible();
  await dialog.getByRole("button", { name: "Create campaign" }).click();
  await expect(dialog).toBeHidden();

  const created = must(
    await admin()
      .from("campaigns")
      .select("id, currency, created_by")
      .eq("name", name)
      .single(),
    "created campaign",
  );
  try {
    expect(created.created_by).toBe(USERS.dm.id);
    expect(created.currency).toMatchObject({ kind: "decimal", name: "Dollars", gpValue: 10000 });
    const next = page.getByRole("region", { name: "Next steps" });
    await expect(next.getByRole("link", { name: /Invite players/ })).toBeVisible();
    await expect(next.getByRole("link", { name: /Add mechanics/ })).toHaveAttribute(
      "href",
      "/dm/mechanics",
    );
    await expect(page.getByText(/Dollars · 1 GP = \$100/)).toBeVisible();
  } finally {
    await admin().from("campaigns").delete().eq("id", created.id);
  }
});

test("R19: changing a campaign's money converts every wallet and shows the result", async ({
  campaign,
  openAs,
}) => {
  must(
    await admin()
      .from("characters")
      .update({ money: { gp: 142, cp: 7 } })
      .eq("id", campaign.characters.player1.id)
      .select("id")
      .single(),
    "starting money",
  );
  const page = await openAs("dm");
  await page.goto("/dm/campaigns");

  await page.getByRole("button", { name: "Change money" }).click();
  const dialog = page.getByRole("dialog", { name: "Change money" });
  await dialog.getByRole("radio", { name: /Dollars/ }).click();
  const row = dialog.getByRole("row", { name: new RegExp(campaign.characters.player1.name) });
  await expect(row).toContainText("142 GP · 7 CP");
  await expect(row).toContainText("$14,207");
  await dialog.getByRole("button", { name: /Change and convert/ }).click();
  await expect(dialog).toBeHidden();

  const { money } = must(
    await admin()
      .from("characters")
      .select("money")
      .eq("id", campaign.characters.player1.id)
      .single(),
    "converted money",
  );
  expect(money).toEqual({ cent: 1_420_700 });
  await expect(page.getByText(/Dollars · 1 GP = \$100/)).toBeVisible();
});
