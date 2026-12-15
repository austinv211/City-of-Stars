import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { service, signedIn, USERS, type Client } from "./clients";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/**
 * The add-on base (stage 2: R4, R5, R7; decisions 0050, 0052).
 *
 * Only the DM switches an add-on on or off. The first switch installs its
 * bundle of mechanics, marked with the add-on's id; switching off hides
 * them without deleting anything. Each switch leaves a line for players.
 */

const DENIED = "42501";
const ADDON = "test-addon";
const BUNDLE = {
  meters: [{ key: "focus", scope: "character", name: "Focus", max_value: 5, start_value: 2 }],
  abilities: [{ key: "surge", name: "Surge", cost_meter: "focus", cost_amount: 1, who: "player" }],
  triggers: [
    {
      event_kind: "ability_used",
      event_ability: "surge",
      effect: "notify",
      message: "Surge used",
    },
  ],
};

let fx: RlsFixture;
let dm: Client;
let player: Client;
let outsider: Client;
let dmCharacterId: string;

const enable = (who: Client) =>
  who.rpc("enable_addon", {
    p_campaign_id: fx.campaignId,
    p_addon_id: ADDON,
    p_bundle: BUNDLE,
  });
const disable = (who: Client) =>
  who.rpc("disable_addon", { p_campaign_id: fx.campaignId, p_addon_id: ADDON });

async function owned(table: "campaign_meters" | "campaign_abilities" | "mechanic_triggers") {
  const { data } = await service
    .from(table)
    .select("id, enabled")
    .eq("campaign_id", fx.campaignId)
    .eq("addon_id", ADDON);
  return data ?? [];
}

async function clear() {
  for (const t of [
    "campaign_addons",
    "mechanic_triggers",
    "campaign_abilities",
    "campaign_meters",
    "addon_notices",
  ] as const) {
    await service.from(t).delete().eq("campaign_id", fx.campaignId);
  }
}

beforeAll(async () => {
  fx = await setupRlsFixture();
  [dm, player, outsider] = await Promise.all([
    signedIn(USERS.dm),
    signedIn(USERS.player1),
    signedIn(USERS.player2),
  ]);
  const { data, error } = await service
    .from("characters")
    .insert({ name: "DM NPC", owner_id: USERS.dm.id, campaign_id: fx.campaignId, class: "Fighter", species: "Human", background: "Soldier", level: 1, status: "active", hp_max: 10, hp_current: 10, ac: 12 })
    .select("id")
    .single<{ id: string }>();
  if (error) throw error;
  dmCharacterId = data.id;
});

afterAll(async () => {
  await clear();
  await teardownRlsFixture();
});

beforeEach(clear);

describe("switching (R4)", () => {
  it("R4: only the campaign's DM switches an add-on on or off", async () => {
    for (const who of [player, outsider]) {
      expect((await enable(who)).error?.code).toBe(DENIED);
      expect((await disable(who)).error?.code).toBe(DENIED);
    }
  });

  it("R4: the first switch on installs the bundle, marked as the add-on's", async () => {
    const { error } = await enable(dm);
    expect(error).toBeNull();
    expect(await owned("campaign_meters")).toEqual([expect.objectContaining({ enabled: true })]);
    expect(await owned("campaign_abilities")).toHaveLength(1);
    expect(await owned("mechanic_triggers")).toHaveLength(1);
    const { data: ability } = await service
      .from("campaign_abilities")
      .select("cost_meter_id, who")
      .eq("addon_id", ADDON)
      .single<{ cost_meter_id: string; who: string }>();
    const [meter] = await owned("campaign_meters");
    expect(ability).toEqual({ cost_meter_id: meter.id, who: "player" });
  });

  it("R4: off hides the add-on's mechanics; on again restores the same rows", async () => {
    await enable(dm);
    const [before] = await owned("campaign_meters");
    await disable(dm);
    expect((await owned("campaign_meters")).map((r) => r.enabled)).toEqual([false]);
    expect((await owned("mechanic_triggers")).map((r) => r.enabled)).toEqual([false]);
    const { data: seen } = await player
      .from("campaign_meters")
      .select("id")
      .eq("campaign_id", fx.campaignId);
    expect(seen).toEqual([]);

    await enable(dm);
    expect(await owned("campaign_meters")).toEqual([{ id: before.id, enabled: true }]);
    expect(await owned("campaign_abilities")).toHaveLength(1);
  });

  it("R4: members read which add-ons are on; only the DM writes them directly", async () => {
    await enable(dm);
    const { data } = await player
      .from("campaign_addons")
      .select("addon_id, enabled")
      .eq("campaign_id", fx.campaignId);
    expect(data).toEqual([{ addon_id: ADDON, enabled: true }]);
    const { data: hidden } = await outsider
      .from("campaign_addons")
      .select("addon_id")
      .eq("campaign_id", fx.campaignId);
    expect(hidden).toEqual([]);
    await player
      .from("campaign_addons")
      .update({ enabled: false })
      .eq("campaign_id", fx.campaignId);
    const { data: still } = await service
      .from("campaign_addons")
      .select("enabled")
      .eq("campaign_id", fx.campaignId)
      .single<{ enabled: boolean }>();
    expect(still?.enabled).toBe(true);
  });
});

describe("notices (R4, decision 0052)", () => {
  it("R4: each switch leaves a line that members read and outsiders don't", async () => {
    await enable(dm);
    await disable(dm);
    const { data } = await player
      .from("addon_notices")
      .select("addon_id, enabled")
      .eq("campaign_id", fx.campaignId)
      .order("created_at");
    expect(data).toEqual([
      { addon_id: ADDON, enabled: true },
      { addon_id: ADDON, enabled: false },
    ]);
    const { data: none } = await outsider
      .from("addon_notices")
      .select("id")
      .eq("campaign_id", fx.campaignId);
    expect(none).toEqual([]);
  });

  it("R4: a player marks their own notices read, and no one else's", async () => {
    const mine = await player
      .from("addon_notice_reads")
      .upsert({ user_id: USERS.player1.id, campaign_id: fx.campaignId, seen_at: new Date().toISOString() });
    expect(mine.error).toBeNull();
    const theirs = await player
      .from("addon_notice_reads")
      .upsert({ user_id: USERS.dm.id, campaign_id: fx.campaignId, seen_at: new Date().toISOString() });
    expect(theirs.error?.code).toBe(DENIED);
  });
});

describe("tuning while on (R5)", () => {
  it("R5: the add-on's mechanics can't be deleted while it is on", async () => {
    await enable(dm);
    const [meter] = await owned("campaign_meters");
    const { error } = await dm.from("campaign_meters").delete().eq("id", meter.id);
    expect(error?.message).toMatch(/add-on/i);
    const renamed = await dm.from("campaign_meters").update({ name: "Resolve" }).eq("id", meter.id);
    expect(renamed.error).toBeNull();
  });
});

describe("add-on data (R7, R8)", () => {
  async function write(who: Client, characterId: string) {
    return who
      .from("character_addon_data")
      .upsert({ character_id: characterId, addon_id: ADDON, data: { n: 1 }, data_version: 1 })
      .select("character_id");
  }

  it("R7: a player writes add-on data for their own character only", async () => {
    await enable(dm);
    const own = await write(player, fx.characterId);
    expect(own.error).toBeNull();
    const other = await write(player, dmCharacterId);
    expect(other.error?.code).toBe(DENIED);
    expect((await write(outsider, fx.characterId)).error?.code).toBe(DENIED);
  });

  it("R7: the DM writes add-on data for any character in the campaign", async () => {
    expect((await write(dm, fx.characterId)).error).toBeNull();
  });
});
