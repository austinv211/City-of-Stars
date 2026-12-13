import { test, expect } from "./fixtures";
import { admin, must } from "./support/admin";
import { AppShell } from "./pages/AppShell";
import { settlePrompt } from "./pages/choices";

/**
 * Plan choices-follow-ups R1, R2 (decision 0020): a Druid picks its known
 * Beast forms in the Wild Shape row, shape-shifts into one, and returns.
 */

async function stored(id: string) {
  const row = must(
    await admin()
      .from("characters")
      .select("wild_shape, hp_temp, build, character_resources(name, current)")
      .eq("id", id)
      .single(),
    "character",
  );
  const build = row.build as { decisions: Record<string, string[] | undefined> } | null;
  return {
    form: row.wild_shape,
    tempHp: row.hp_temp,
    forms: build?.decisions["class:druid/wild-shape-forms-2"] ?? [],
    uses: row.character_resources.find((r) => r.name === "Wild Shape")?.current,
  };
}

test("R1, R2: a Druid picks forms, shape-shifts into one and returns", async ({
  openAs,
  campaign,
}) => {
  // A level 3 Druid's prompt has a couple of dozen picks to fill.
  test.setTimeout(120_000);
  const druid = campaign.characters.player1;
  const db = admin();
  must(
    await db
      .from("characters")
      .update({ class: "Druid", background: "Sage" })
      .eq("id", druid.id)
      .select("id")
      .single(),
    "druid",
  );
  must(
    await db
      .from("character_resources")
      .insert({ character_id: druid.id, name: "Wild Shape", current: 2, max: 2 })
      .select("id")
      .single(),
    "uses",
  );

  const page = await openAs("player1");
  await page.goto(`/characters/${druid.id}`);
  await new AppShell(page).expectSignedIn();
  // R1: the prompt's Wild Shape forms are picked like any choice.
  await settlePrompt(page, "Circle of the Land");
  const picked = (await stored(druid.id)).forms;
  expect(picked).toHaveLength(4);

  const row = page.locator('[data-feature="Wild Shape"]');
  const known = row.getByRole("listitem");
  await expect(known).toHaveCount(4);
  const first = known.first();
  const form = must(
    await db
      .from("ruleset_content")
      .select("data")
      .eq("kind", "monster")
      .eq("key", picked[0])
      .single(),
    "form",
  ).data as { name: string } | null;
  const name = form?.name ?? "";

  await first.getByRole("button", { name: "Stat block" }).click();
  const dialog = page.getByRole("dialog", { name });
  await expect(dialog).toContainText("Actions");
  await page.keyboard.press("Escape");

  // R2: shape-shift spends a use and grants Temp HP equal to the Druid level.
  await first.getByRole("button", { name: `Shape-shift into ${name}` }).click();
  const banner = page.getByRole("region", { name: "Shape-shifted" });
  await expect(banner).toContainText(`Shape-shifted: ${name}`);
  await expect
    .poll(() => stored(druid.id))
    .toMatchObject({ form: picked[0], tempHp: 3, uses: 1 });
  await expect(page.getByRole("button", { name: "Edit Character" })).toBeHidden();

  await banner.getByRole("button", { name: "Return to normal" }).click();
  await expect(banner).toBeHidden();
  await expect.poll(async () => (await stored(druid.id)).form).toBeNull();
});
