import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { service, signedIn, USERS, type Client } from "./clients";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/**
 * Add-on rows that apply to chosen characters (Crimson Thirst R1; decision
 * 0077) and abilities that heal their user (R8; decision 0078).
 */

const ADDON = "members-test";
const BUNDLE = {
  meters: [
    {
      key: "hunger",
      scope: "character",
      name: "Hunger",
      min_value: 0,
      max_value: 5,
      start_value: 1,
      members: true,
    },
  ],
  abilities: [
    {
      key: "heal",
      name: "Heal with Hunger",
      who: "player",
      cost_meter: "hunger",
      cost_amount: 1,
      heals: true,
      members: true,
    },
  ],
  triggers: [],
};

let fx: RlsFixture;
let dm: Client;
let player: Client;
let other: Client;
let meterId: string;
let abilityId: string;

const join = (client: Client, member = true, characterId = fx.characterId) =>
  client.rpc("set_addon_member", {
    p_campaign_id: fx.campaignId,
    p_addon_id: ADDON,
    p_character_id: characterId,
    p_member: member,
  });

const heal = (amount: unknown, client: Client = player) =>
  client.rpc("use_ability", {
    p_ability_id: abilityId,
    p_character_id: fx.characterId,
    p_details: { heal: amount } as never,
  });

/** The character's Hunger: no stored row means the start value (1), as the engine reads it. */
async function hunger(): Promise<number> {
  const { data } = await service
    .from("meter_values")
    .select("value")
    .eq("meter_id", meterId)
    .eq("character_id", fx.characterId)
    .maybeSingle<{ value: number }>();
  return data?.value ?? 1;
}

async function setHunger(value: number) {
  const { error } = await dm.rpc("set_meter_value", {
    p_meter_id: meterId,
    p_value: value,
    p_character_id: fx.characterId,
    p_notes: "test",
  });
  if (error) throw error;
}

async function rows() {
  const [m, a] = await Promise.all([
    service.from("campaign_meters").select("all_characters, character_ids").eq("id", meterId).single(),
    service.from("campaign_abilities").select("all_characters, character_ids").eq("id", abilityId).single(),
  ]);
  return { meter: m.data, ability: a.data };
}

async function hp() {
  const { data } = await service
    .from("characters")
    .select("hp_current, hp_max")
    .eq("id", fx.characterId)
    .single<{ hp_current: number; hp_max: number }>();
  if (!data) throw new Error("no character");
  return data;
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

async function allowPlayers(on: boolean) {
  await service
    .from("campaign_addons")
    .update({ settings: { players_may_join: on } })
    .eq("campaign_id", fx.campaignId)
    .eq("addon_id", ADDON);
}

beforeAll(async () => {
  fx = await setupRlsFixture();
  [dm, player, other] = await Promise.all([
    signedIn(USERS.dm),
    signedIn(USERS.player1),
    signedIn(USERS.player2),
  ]);
});

afterAll(async () => {
  await clear();
  await teardownRlsFixture();
});

beforeEach(async () => {
  await clear();
  await service
    .from("characters")
    .update({ created_at: new Date().toISOString(), hp_current: 10, hp_max: 30 })
    .eq("id", fx.characterId);
  const { error } = await dm.rpc("enable_addon", {
    p_campaign_id: fx.campaignId,
    p_addon_id: ADDON,
    p_bundle: BUNDLE,
  });
  if (error) throw error;
  const [m, a] = await Promise.all([
    service.from("campaign_meters").select("id").eq("addon_id", ADDON).single<{ id: string }>(),
    service.from("campaign_abilities").select("id").eq("addon_id", ADDON).single<{ id: string }>(),
  ]);
  if (!m.data || !a.data) throw new Error("bundle not installed");
  meterId = m.data.id;
  abilityId = a.data.id;
});

describe("add-on members (R1, decision 0077)", () => {
  it("R1: a members-only bundle row applies to no one at first", async () => {
    expect(await rows()).toEqual({
      meter: { all_characters: false, character_ids: [] },
      ability: { all_characters: false, character_ids: [] },
    });
  });

  it("R1: the DM turns a character: every members row lists them, at the start value", async () => {
    expect((await join(dm)).error).toBeNull();
    const r = await rows();
    expect(r.meter?.character_ids).toEqual([fx.characterId]);
    expect(r.ability?.character_ids).toEqual([fx.characterId]);
    expect(await hunger()).toBe(1);
  });

  it("R1: curing keeps the value; turning again starts at 1 (0074)", async () => {
    await join(dm);
    await setHunger(4);
    expect((await join(dm, false)).error).toBeNull();
    expect((await rows()).meter?.character_ids).toEqual([]);
    expect(await hunger()).toBe(4);
    await join(dm);
    expect(await hunger()).toBe(1);
  });

  it("R1: a player can't turn their character unless the DM allows it", async () => {
    expect((await join(player)).error?.code).toBe("42501");
    expect((await rows()).meter?.character_ids).toEqual([]);
  });

  it("R1: allowed, a player starts their new character as a member, but can't leave", async () => {
    await allowPlayers(true);
    expect((await join(player)).error).toBeNull();
    expect((await rows()).meter?.character_ids).toEqual([fx.characterId]);
    expect((await join(player, false)).error?.code).toBe("42501");
  });

  it("R1: only at creation: not an hour after", async () => {
    await allowPlayers(true);
    const old = new Date(Date.now() - 2 * 3600_000).toISOString();
    await service.from("characters").update({ created_at: old }).eq("id", fx.characterId);
    expect((await join(player)).error?.code).toBe("42501");
  });

  it("R1: a player can't turn someone else's character", async () => {
    await allowPlayers(true);
    expect((await join(other)).error?.code).toBe("42501");
  });

  it("R1: a character from another campaign can't be added", async () => {
    const { error } = await join(dm, true, "00000000-0000-4000-9999-000000000001");
    expect(error).not.toBeNull();
  });
});

describe("healing abilities (R8, decision 0078)", () => {
  beforeEach(async () => {
    await join(dm);
  });

  it("R8: healing costs 1 Hunger and restores the rolled HP, together", async () => {
    const { data, error } = await heal(7);
    expect(error).toBeNull();
    expect(data).toMatchObject({ status: "applied" });
    expect((await hp()).hp_current).toBe(17);
    expect(await hunger()).toBe(2);
  });

  it("R8: healing stops at the HP maximum", async () => {
    await heal(99);
    expect((await hp()).hp_current).toBe(30);
  });

  it("R8: at Hunger 5 there is no healing", async () => {
    await setHunger(5);
    const { error } = await heal(5);
    expect(error?.message).toMatch(/Hunger/);
    expect((await hp()).hp_current).toBe(10);
  });

  it("R8: the amount must be 1 to 999", async () => {
    for (const bad of [0, -3, 1000, "5", null]) {
      expect((await heal(bad)).error?.code).toBe("22023");
    }
    expect((await hp()).hp_current).toBe(10);
  });

  it("R8: a character who isn't a member can't heal this way", async () => {
    await join(dm, false);
    expect((await heal(5)).error).not.toBeNull();
    expect((await hp()).hp_current).toBe(10);
  });
});
