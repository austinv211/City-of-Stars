import { test, expect } from "./fixtures";
import { admin, must } from "./support/admin";
import { AppShell } from "./pages/AppShell";
import { settlePrompt } from "./pages/choices";
import { DmEncountersPage } from "./pages/DmEncountersPage";
import { EncounterPage } from "./pages/EncounterPage";
import { activeEncounter, participantFor } from "./support/encounter";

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

/**
 * Plan wild-forms-addon R1a, R1b, R1c (decisions 0053, 0054): in an
 * encounter, Wild Shape takes the Bonus Action on the Druid's own turn, the
 * Cast controls give way, and the Stunned condition ends the form.
 */
test("R1a-R1c: Wild Shape in an encounter follows the 2024 rules", async ({
  openAs,
  campaign,
}) => {
  const druid = campaign.characters.player1;
  const db = admin();
  must(
    await db
      .from("characters")
      .update({
        class: "Druid",
        level: 3,
        hp_temp: 0,
        build: {
          ruleset: "dnd-2024",
          selection: {
            species: "human",
            background: "sage",
            class: "druid",
            subclass: null,
            level: 3,
            backgroundAbilities: {},
          },
          decisions: { "class:druid/wild-shape-forms-2": ["wolf", "rat"] },
        },
      })
      .eq("id", druid.id)
      .select("id")
      .single(),
    "druid",
  );

  const page = await openAs("dm");
  const list = new DmEncountersPage(page);
  await list.goto();
  await list.runTemplate("Goblin Ambush");
  const enc = new EncounterPage(page);
  const { id: encounterId } = await activeEncounter(campaign.id);
  const me = await participantFor(campaign.id, druid.id);
  const turn = (participantId: string) =>
    db
      .from("encounters")
      .update({ current_participant_id: participantId })
      .eq("id", encounterId);
  const bonusUsed = async () =>
    must(
      await db
        .from("encounter_participants")
        .select("bonus_used")
        .eq("id", me.id)
        .single(),
      "participant",
    ).bonus_used;
  const form = async () =>
    must(
      await db
        .from("characters")
        .select("transformation, hp_temp")
        .eq("id", druid.id)
        .single(),
      "character",
    );

  await enc.select(me.id, druid.name);
  const section = page.getByRole("region", { name: "Wild Shape" });

  await test.step("R1a: not on someone else's turn", async () => {
    const goblin = must(
      await db
        .from("encounter_participants")
        .select("id")
        .eq("encounter_id", encounterId)
        .eq("is_player", false)
        .limit(1)
        .single(),
      "goblin",
    );
    await turn(goblin.id);
    await section.getByRole("button", { name: "Shape-shift into Wolf" }).click();
    await expect(section.getByRole("alert")).toHaveText(
      "Wait for your turn: Wild Shape takes a Bonus Action.",
    );
  });

  await test.step("R1a, R1c: on the Druid's turn it spends the Bonus Action", async () => {
    await turn(me.id);
    await section.getByRole("button", { name: "Shape-shift into Wolf" }).click();
    await expect(section).toContainText("Wolf · up to 1 h");
    await expect.poll(bonusUsed).toBe(true);
    expect(await form()).toMatchObject({
      transformation: { kind: "wild_shape", form: "wolf" },
      hp_temp: 3,
    });
  });

  await test.step("R1a: leaving the form needs a Bonus Action too", async () => {
    await section.getByRole("button", { name: "Return to normal" }).click();
    await expect(section.getByRole("alert")).toHaveText(
      "Your Bonus Action is spent this turn.",
    );
  });

  await test.step("R1b: the Stunned condition ends the form", async () => {
    must(
      await db
        .from("characters")
        .update({ conditions: ["Stunned"] })
        .eq("id", druid.id)
        .select("id")
        .single(),
      "stunned",
    );
    await expect.poll(async () => (await form()).transformation).toBeNull();
    await expect(
      section.getByRole("button", { name: "Shape-shift into Wolf" }),
    ).toBeVisible();
  });
});
