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

/** A level 3 Druid who knows the Wolf and Rat forms, with 2 of 2 uses. */
async function makeDruid(id: string) {
  const db = admin();
  await db
    .from("character_resources")
    .delete()
    .eq("character_id", id)
    .eq("name", "Wild Shape");
  await db
    .from("character_features")
    .delete()
    .eq("character_id", id)
    .eq("name", "Wild Shape");
  // The sheet lists known forms inside the Wild Shape feature's row.
  must(
    await db
      .from("character_features")
      .insert({ character_id: id, name: "Wild Shape", level_gained: 2 })
      .select("id")
      .single(),
    "feature",
  );
  must(
    await db
      .from("characters")
      .update({
        class: "Druid",
        level: 3,
        hp_current: 20,
        hp_temp: 0,
        hit_dice_current: 3,
        conditions: [],
        transformation: null,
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
      .eq("id", id)
      .select("id")
      .single(),
    "druid",
  );
  must(
    await db
      .from("character_resources")
      .insert({ character_id: id, name: "Wild Shape", current: 2, max: 2 })
      .select("id")
      .single(),
    "uses",
  );
}

async function setCharacter(id: string, values: Record<string, unknown>) {
  must(
    await admin().from("characters").update(values).eq("id", id).select("id").single(),
    "character",
  );
}

async function setUses(id: string, current: number) {
  must(
    await admin()
      .from("character_resources")
      .update({ current })
      .eq("character_id", id)
      .eq("name", "Wild Shape")
      .select("id")
      .single(),
    "uses",
  );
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
  await makeDruid(druid.id);
  must(
    await db
      .from("character_spells")
      .insert({
        character_id: druid.id,
        name: "Thunderwave",
        level: 1,
        damage_dice: "2d8",
        damage_type: "thunder",
        is_prepared: true,
      })
      .select("id")
      .single(),
    "spell",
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

/**
 * Plan wild-forms-addon R1b, R1d, R1e (decisions 0053, 0054): on the sheet,
 * every way out of a form: Return to normal, 0 HP and a Long Rest; a Short
 * Rest gives one use back, not all of them.
 */
test("R1b, R1d, R1e: every way a form ends on the sheet, and rests", async ({
  openAs,
  campaign,
}) => {
  const druid = campaign.characters.player1;
  await makeDruid(druid.id);
  const page = await openAs("player1");
  await page.goto(`/characters/${druid.id}`);
  await new AppShell(page).expectSignedIn();
  const banner = page.getByRole("region", { name: "Shape-shifted" });
  const shiftInto = (name: string) =>
    page.getByRole("button", { name: `Shape-shift into ${name}` }).click();
  const current = async () =>
    must(
      await admin()
        .from("characters")
        .select(
          "transformation, wild_shape, hp_temp, character_resources(name, current)",
        )
        .eq("id", druid.id)
        .single(),
      "character",
    );
  const uses = async () =>
    (await current()).character_resources.find((r) => r.name === "Wild Shape")?.current;

  await test.step("R1b, R1d: the form shows its duration and stops spellcasting", async () => {
    await shiftInto("Wolf");
    await expect(banner).toContainText("Shape-shifted: Wolf");
    await expect(banner).toContainText("Lasts up to 1 hour.");
    await expect(
      page.getByText(/Can't cast spells in Wild Shape\. Spells you were/),
    ).toBeVisible();
    expect(await current()).toMatchObject({
      transformation: { kind: "wild_shape", form: "wolf" },
      wild_shape: "wolf",
      hp_temp: 3,
    });
    await banner.getByRole("button", { name: "Return to normal" }).click();
    await expect(banner).toBeHidden();
    await expect(page.getByText(/Can't cast spells in Wild Shape/)).toBeHidden();
    await expect.poll(async () => (await current()).transformation).toBeNull();
  });

  await test.step("R1b: dropping to 0 HP ends the form", async () => {
    await shiftInto("Rat");
    await expect(banner).toContainText("Shape-shifted: Rat");
    await setCharacter(druid.id, { hp_current: 0 });
    await expect.poll(async () => (await current()).transformation).toBeNull();
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Shape-shift into Rat" }),
    ).toBeVisible();
    await expect(banner).toBeHidden();
  });

  await test.step("R1e: a Short Rest gives back one use", async () => {
    await setCharacter(druid.id, { hp_current: 20 });
    await setUses(druid.id, 0);
    await page.reload();
    await page.getByRole("button", { name: "Short Rest" }).click();
    const rest = page.getByRole("dialog", { name: "Short Rest" });
    await rest.getByRole("button", { name: "+" }).click();
    await rest.getByRole("button", { name: "Rest", exact: true }).click();
    await rest.getByRole("button", { name: "Done" }).click();
    await expect.poll(uses).toBe(1);
  });

  await test.step("R1b: a Long Rest ends the form and gives every use back", async () => {
    await shiftInto("Wolf");
    await expect(banner).toBeVisible();
    await expect.poll(uses).toBe(0);
    await page.getByRole("button", { name: "Long Rest" }).click();
    await expect(banner).toBeHidden();
    await expect
      .poll(current)
      .toMatchObject({ transformation: null, wild_shape: null });
    await expect.poll(uses).toBe(2);
  });
});

/**
 * Plan wild-forms-addon R1f (decision 0053): an app from before this change
 * still writes wild_shape, and the sheet shows that form.
 */
test("R1f: a form set by an older app shows on the sheet", async ({
  openAs,
  campaign,
}) => {
  const druid = campaign.characters.player1;
  await makeDruid(druid.id);
  await setCharacter(druid.id, { wild_shape: "rat" });
  const page = await openAs("player1");
  await page.goto(`/characters/${druid.id}`);
  await expect(page.getByRole("region", { name: "Shape-shifted" })).toContainText(
    "Shape-shifted: Rat",
  );
});

/**
 * Plan wild-forms-addon R1a (decision 0054): the DM can return a player to
 * normal from the sheet, even when it isn't that player's turn.
 */
test("R1a: the DM returns a Druid to normal on someone else's turn", async ({
  openAs,
  campaign,
}) => {
  const druid = campaign.characters.player1;
  await makeDruid(druid.id);
  const page = await openAs("dm");
  const list = new DmEncountersPage(page);
  await list.goto();
  await list.runTemplate("Goblin Ambush");
  const { id: encounterId } = await activeEncounter(campaign.id);
  const db = admin();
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
  must(
    await db
      .from("encounters")
      .update({ current_participant_id: goblin.id })
      .eq("id", encounterId)
      .select("id")
      .single(),
    "turn",
  );
  await setCharacter(druid.id, {
    transformation: {
      kind: "wild_shape",
      form: "wolf",
      started_at: new Date().toISOString(),
      by: null,
    },
  });

  await page.goto(`/dm/characters/${druid.id}`);
  const banner = page.getByRole("region", { name: "Shape-shifted" });
  await expect(banner).toContainText("Shape-shifted: Wolf");
  await banner.getByRole("button", { name: "Return to normal" }).click();
  await expect(banner).toBeHidden();
  await expect
    .poll(
      async () =>
        must(
          await db
            .from("characters")
            .select("transformation")
            .eq("id", druid.id)
            .single(),
          "character",
        ).transformation,
    )
    .toBeNull();
});
