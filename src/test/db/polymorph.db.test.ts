import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { service, signedIn, USERS, type Client } from "./clients";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/**
 * Polymorph (plan wild-forms-addon R7; decision 0069). A transforming
 * ability can name another character as its target, spend the user's spell
 * slot and need their concentration. Approved, it spends the slot, marks
 * the caster concentrating, and gives the target the Beast and Temporary
 * Hit Points equal to its HP. It ends at 0 Temporary Hit Points and when
 * the caster stops concentrating.
 */

const ADDON = "wild-test";
const BUNDLE = {
  meters: [],
  abilities: [
    {
      key: "polymorph",
      name: "Polymorph",
      who: "approval",
      slot: "action",
      transforms: true,
      targets_others: true,
      spell_slot: 4,
      concentration: true,
    },
  ],
  triggers: [],
};

let fx: RlsFixture;
let dm: Client;
let player: Client;
let abilityId: string;
/** The DM's character in the campaign: the target. */
let targetId: string;

const toad = (target = targetId, hp = 39) => ({
  transformation: { kind: "polymorph", form: "giant-toad", hp },
  target,
});

const cast = (details: unknown = toad(), client: Client = player) =>
  client.rpc("use_ability", {
    p_ability_id: abilityId,
    p_character_id: fx.characterId,
    p_details: details as never,
  });

async function approve() {
  const { data } = await service
    .from("ability_requests")
    .select("id")
    .eq("ability_id", abilityId)
    .eq("status", "open")
    .single<{ id: string }>();
  return dm.rpc("answer_ability_request", { p_request_id: data?.id ?? "", p_approve: true });
}

async function row(id: string) {
  const { data } = await service
    .from("characters")
    .select("transformation, hp_temp, concentrating_on")
    .eq("id", id)
    .single<{
      transformation: { kind: string; form: string; caster?: string } | null;
      hp_temp: number;
      concentrating_on: string | null;
    }>();
  if (!data) throw new Error("no character");
  return data;
}

async function slots() {
  const { data } = await service
    .from("character_spell_slots")
    .select("spell_level, slots_expended")
    .eq("character_id", fx.characterId)
    .order("spell_level");
  return data ?? [];
}

async function setSlots(levels: Record<number, number>) {
  await service.from("character_spell_slots").delete().eq("character_id", fx.characterId);
  const rows = Object.entries(levels).map(([level, total]) => ({
    character_id: fx.characterId,
    spell_level: Number(level),
    slots_total: total,
    slots_expended: 0,
  }));
  if (rows.length) await service.from("character_spell_slots").insert(rows);
}

async function clear() {
  for (const t of [
    "campaign_addons",
    "mechanic_triggers",
    "ability_requests",
    "campaign_abilities",
    "campaign_meters",
    "addon_notices",
  ] as const) {
    await service.from(t).delete().eq("campaign_id", fx.campaignId);
  }
}

beforeAll(async () => {
  fx = await setupRlsFixture();
  [dm, player] = await Promise.all([signedIn(USERS.dm), signedIn(USERS.player1)]);
  const { data, error } = await service
    .from("characters")
    .insert({
      campaign_id: fx.campaignId,
      owner_id: USERS.dm.id,
      name: "Corin Testward",
      class: "Wizard",
      species: "Elf",
      background: "Sage",
      level: 5,
      status: "active",
      hp_max: 30,
      hp_current: 30,
      ac: 12,
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !data) throw error ?? new Error("target");
  targetId = data.id;
});

afterAll(async () => {
  await clear();
  await service.from("character_spell_slots").delete().eq("character_id", fx.characterId);
  await service.from("characters").delete().eq("id", targetId);
  await teardownRlsFixture();
});

beforeEach(async () => {
  await clear();
  const reset = { transformation: null, wild_shape: null, hp_temp: 0, concentrating_on: null };
  await service.from("characters").update(reset).in("id", [fx.characterId, targetId]);
  await setSlots({ 3: 2, 4: 1, 5: 1 });
  const { error } = await dm.rpc("enable_addon", {
    p_campaign_id: fx.campaignId,
    p_addon_id: ADDON,
    p_bundle: BUNDLE,
  });
  if (error) throw error;
  const { data } = await service
    .from("campaign_abilities")
    .select("id")
    .eq("addon_id", ADDON)
    .single<{ id: string }>();
  if (!data) throw new Error("bundle not installed");
  abilityId = data.id;
});

describe("Polymorph (R7)", () => {
  it("R7: the bundle installs the target, slot and concentration flags", async () => {
    const { data } = await service
      .from("campaign_abilities")
      .select("targets_others, spell_slot, concentration")
      .eq("id", abilityId)
      .single();
    expect(data).toEqual({ targets_others: true, spell_slot: 4, concentration: true });
  });

  it("R7: a player's cast waits for the DM; approved, it all happens at once", async () => {
    const { data, error } = await cast();
    expect(error).toBeNull();
    expect(data).toMatchObject({ status: "requested" });
    expect((await row(targetId)).transformation).toBeNull();

    expect((await approve()).error).toBeNull();
    const target = await row(targetId);
    expect(target.transformation).toMatchObject({
      kind: "polymorph",
      form: "giant-toad",
      caster: fx.characterId,
    });
    expect(target.hp_temp).toBe(39);
    expect((await row(fx.characterId)).concentrating_on).toBe("Polymorph");
    // The lowest free slot of level 4 or higher.
    expect(await slots()).toEqual([
      { spell_level: 3, slots_expended: 0 },
      { spell_level: 4, slots_expended: 1 },
      { spell_level: 5, slots_expended: 0 },
    ]);
  });

  it("R7: with no slot of level 4 or higher left, approval is refused", async () => {
    await setSlots({ 3: 2, 4: 0 });
    await cast();
    const { error } = await approve();
    expect(error?.message).toMatch(/spell slot of level 4/);
    expect((await row(targetId)).transformation).toBeNull();
  });

  it("R7: the target must be a character in the campaign", async () => {
    const { error } = await cast(toad("00000000-0000-4000-9100-0000000000ff"));
    expect(error?.message).toMatch(/not in this campaign/);
  });

  it("R7: Polymorph needs the Beast's HP", async () => {
    const { error } = await cast({
      transformation: { kind: "polymorph", form: "giant-toad" },
      target: targetId,
    });
    expect(error?.message).toMatch(/needs a form to take/);
  });

  it("R7: it ends when its Temporary Hit Points run out, and so does concentration", async () => {
    await cast(toad(targetId, 39), dm);
    expect((await row(targetId)).transformation).not.toBeNull();
    await service.from("characters").update({ hp_temp: 0 }).eq("id", targetId);
    expect((await row(targetId)).transformation).toBeNull();
    expect((await row(fx.characterId)).concentrating_on).toBeNull();
  });

  it("R7: it ends, and its Temporary Hit Points go, when the caster stops concentrating", async () => {
    await cast(toad(), dm);
    expect((await row(targetId)).transformation).not.toBeNull();
    await player.from("characters").update({ concentrating_on: null }).eq("id", fx.characterId);
    const target = await row(targetId);
    expect(target.transformation).toBeNull();
    expect(target.hp_temp).toBe(0);
  });

  it("R7: Return to normal ends it and the caster's concentration on it", async () => {
    await cast(toad(), dm);
    expect((await row(targetId)).transformation).not.toBeNull();
    await dm.from("characters").update({ transformation: null }).eq("id", targetId);
    expect((await row(targetId)).hp_temp).toBe(0);
    expect((await row(fx.characterId)).concentrating_on).toBeNull();
  });

  it("R7: another change of form ends it, its Temporary Hit Points and the concentration", async () => {
    await cast(toad(), dm);
    expect((await row(targetId)).hp_temp).toBe(39);
    await dm
      .from("characters")
      .update({ transformation: { kind: "disguise", form: "Old Wen" } })
      .eq("id", targetId);
    expect((await row(targetId)).hp_temp).toBe(0);
    expect((await row(fx.characterId)).concentrating_on).toBeNull();
  });

  it("R7: a player can't forge a link to someone else's concentration", async () => {
    await service.from("characters").update({ concentrating_on: "Bless" }).eq("id", targetId);
    await player
      .from("characters")
      .update({
        transformation: { kind: "ultimate", form: "owlbear", caster: targetId, spell: "Bless" },
      })
      .eq("id", fx.characterId);
    expect((await row(fx.characterId)).transformation?.caster).toBeUndefined();
    await player.from("characters").update({ transformation: null }).eq("id", fx.characterId);
    expect((await row(targetId)).concentrating_on).toBe("Bless");
  });

  it("R7: casting Polymorph again ends the first one", async () => {
    await cast(toad(), dm);
    expect((await row(targetId)).transformation).not.toBeNull();
    expect((await cast(toad(fx.characterId), dm)).error).toBeNull();
    const first = await row(targetId);
    expect(first.transformation).toBeNull();
    expect(first.hp_temp).toBe(0);
    const me = await row(fx.characterId);
    expect(me.transformation).toMatchObject({ kind: "polymorph", caster: fx.characterId });
    expect(me.concentrating_on).toBe("Polymorph");
  });

  it("R7: a caster can polymorph themselves", async () => {
    await cast(toad(fx.characterId), dm);
    const me = await row(fx.characterId);
    expect(me.transformation).toMatchObject({ kind: "polymorph", caster: fx.characterId });
    expect(me.concentrating_on).toBe("Polymorph");
  });
});

describe("disguises (R7)", () => {
  it("R7: the owner puts on a disguise with a name and picture, and it changes no numbers", async () => {
    const disguise = { kind: "disguise", form: "Old Wen", art: "https://example.test/wen.png" };
    const { error } = await player
      .from("characters")
      .update({ transformation: disguise })
      .eq("id", fx.characterId);
    expect(error).toBeNull();
    expect((await row(fx.characterId)).transformation).toMatchObject(disguise);
  });

  it("R7: a disguise's name is 1 to 60 characters", async () => {
    const { error } = await player
      .from("characters")
      .update({ transformation: { kind: "disguise", form: "x".repeat(61) } })
      .eq("id", fx.characterId);
    expect(error?.message).toMatch(/characters_transformation/);
  });
});
