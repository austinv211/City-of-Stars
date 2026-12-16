import { test, expect } from "./fixtures";

/**
 * Money on the sheet (R14). Buying something at a shop is play, not an
 * edit, so the owner and the DM change money without Edit Character
 * (decision 0044).
 */

for (const role of ["player1", "dm"] as const) {
  test(`decision 0044: ${role === "dm" ? "the DM" : "the owner"} adds and spends money without Edit Character`, async ({
    campaign,
    openAs,
  }) => {
    const page = await openAs(role);
    const base = role === "dm" ? "/dm/characters" : "/characters";
    await page.goto(`${base}/${campaign.characters.player1.id}`);
    const money = page.getByRole("region", { name: "Money" });
    await expect(money).toBeVisible();
    await expect(page.getByRole("button", { name: "Done" })).toHaveCount(0);

    await money.getByRole("button", { name: "Add", exact: true }).click();
    await money.getByLabel("Amount").fill("10");
    await money.getByRole("button", { name: "Add 10 GP" }).click();
    await expect(money.getByLabel("10 GP")).toBeVisible();

    await money.getByRole("button", { name: "Spend", exact: true }).first().click();
    await money.getByLabel("Amount").fill("4");
    await money.getByRole("button", { name: "Spend 4 GP" }).click();
    await expect(money.getByLabel("6 GP")).toBeVisible();
  });
}
