import { test, expect } from "./fixtures";
import { AppShell } from "./pages/AppShell";
import { admin, must } from "./support/admin";

/** A crimson oval on a transparent ground: the portrait must not show round it. */
const CUTOUT = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAA2klEQVR42u2bsRWDQAxDOZcZggEzUAZkiLQwARSJdbbgq+Vhnb+FG2BZEEIIIfRUjQrTz2vdz669v9u4LYCrxqtAjG6NzwYRnZvPuL8UQNbhlRCie/NqCOHQvLKufAd0V7hMX1WfBDhNX+FDAtymn+1HAhynn+lLAgAAAABYLsAsfxIAAAAAAAAAAAAAAACAHzX7bW62PwkAAAAAUL6IKn1JQKdpVPiRgI5TmelDAjpPZ0Z9EuAwJWXdcImqCmo4PK/KvSLfAf8eXr1U+Vq8YvN2+l8AIYQQerAOT/JcXrUD0kYAAAAASUVORK5CYII=",
  "base64",
);

/** Plan frenzy-art-and-dm-list (decision 0095). */
test("R1: a frenzy picture with transparency hides the portrait under it", async ({
  openAs,
  campaign,
}, testInfo) => {
  test.setTimeout(150_000);
  const hero = campaign.characters.player1;
  const db = admin();
  const dm = await openAs("dm");
  await dm.goto("/dm/addons");
  const toggle = dm.getByRole("switch", { name: "Crimson Thirst" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await dm.goto(`/dm/characters/${hero.id}`);
  await dm.getByRole("button", { name: "Turn into a vampire" }).click();
  await expect(dm.getByText("Hunger 1 / 5")).toBeVisible();
  const frenzy = must(
    await db
      .from("campaign_meters")
      .select("id")
      .eq("campaign_id", campaign.id)
      .eq("addon_key", "frenzy")
      .single(),
    "frenzy meter",
  );
  must(
    await db
      .from("meter_values")
      .upsert(
        { meter_id: frenzy.id, character_id: hero.id, value: 1 },
        { onConflict: "meter_id,character_id" },
      )
      .select(),
    "frenzied",
  );

  const page = await openAs("player1");
  await page.goto(`/characters/${hero.id}`);
  await new AppShell(page).expectSignedIn();
  await page.getByLabel("Set frenzy portrait").setInputFiles({
    name: "cutout.png",
    mimeType: "image/png",
    buffer: CUTOUT,
  });
  const face = page.getByRole("img", { name: "Frenzied" }).first();
  await expect(face).toHaveAttribute("src", /character-portraits/);
  const backing = await face.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(backing).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
  await expect(
    page
      .getByRole("navigation", { name: "Main" })
      .or(page.getByLabel("More navigation"))
      .first(),
  ).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("frenzy-art.png") });
});

test("R2: the DM's list splits each player's characters by status", async ({
  openAs,
  campaign,
}, testInfo) => {
  must(
    await admin()
      .from("characters")
      .update({ status: "draft" })
      .eq("id", campaign.characters.player2.id)
      .select("id"),
    "draft",
  );
  const dm = await openAs("dm");
  await dm.goto("/dm/characters");
  await new AppShell(dm).expectSignedIn();
  const two = dm.getByRole("region", { name: "Test Player Two" });
  await expect(two.getByRole("heading", { name: "Drafts" })).toBeVisible();
  await expect(two.getByText(campaign.characters.player2.name)).toBeVisible();
  const one = dm.getByRole("region", { name: "Test Player One" });
  await expect(one.getByRole("heading", { name: "Active" })).toBeVisible();
  await dm.screenshot({ path: testInfo.outputPath("dm-list.png") });
});
