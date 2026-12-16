import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Json } from "@/types/database";
import { service, signedIn, USERS, type Client } from "./clients";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/**
 * Feeding, stopping and siring (Crimson Thirst R5–R7; decisions 0082, 0083):
 * Feed and Give your blood go through the DM's inbox, and the feeds table
 * runs what follows.
 */

const ADDON = "feed-test";
const member = { scope: "character", min_value: 0, members: true };
const BUNDLE = {
  meters: [
    { ...member, key: "hunger", name: "Hunger", max_value: 5, start_value: 1 },
    { ...member, key: "frenzy", name: "Frenzy", max_value: 1, start_value: 0 },
  ],
  abilities: [
    { key: "feed", name: "Feed", who: "approval", effect: "feed", members: true },
    { key: "blood", name: "Give your blood", who: "approval", effect: "give_blood", members: true },
  ],
  triggers: [],
};

interface Feed {
  id: string;
  status: string;
  blood: string | null;
  size: string;
  cap: number;
  frenzied: boolean;
}

let fx: RlsFixture;
let dm: Client;
let player: Client;
let outsider: Client;
let corin: { characterId: string; participantId: string };
const ids: Record<string, string> = {};

async function meter(key: string, characterId = fx.characterId): Promise<number | null> {
  const { data } = await service
    .from("meter_values")
    .select("value")
    .eq("meter_id", ids[key] ?? "")
    .eq("character_id", characterId)
    .maybeSingle<{ value: number }>();
  return data?.value ?? null;
}

/** Whether the character has joined the add-on: its Hunger applies to them. */
async function isVampire(characterId: string): Promise<boolean> {
  const { data } = await service
    .from("campaign_meters")
    .select("character_ids")
    .eq("id", ids.hunger ?? "")
    .single<{ character_ids: string[] }>();
  return data?.character_ids.includes(characterId) ?? false;
}

async function setMeter(key: string, value: number) {
  const { error } = await dm.rpc("set_meter_value", {
    p_meter_id: ids[key] ?? "",
    p_value: value,
    p_character_id: fx.characterId,
  });
  if (error) throw error;
}

/** The player asks to use an ability; returns the request's details. */
async function use(ability: string, details: Record<string, Json>) {
  const { data, error } = await player.rpc("use_ability", {
    p_ability_id: ids[ability] ?? "",
    p_character_id: fx.characterId,
    p_details: details,
  });
  if (error) throw error;
  const requestId = (data as { request_id: string }).request_id;
  const { data: req } = await service
    .from("ability_requests")
    .select("details")
    .eq("id", requestId)
    .single<{ details: Record<string, unknown> }>();
  return { requestId, details: req?.details ?? {} };
}

async function approve(requestId: string) {
  const { error } = await dm.rpc("answer_ability_request", {
    p_request_id: requestId,
    p_approve: true,
  });
  if (error) throw error;
}

async function feedOn(details: Record<string, Json>): Promise<Feed> {
  const { requestId } = await use("feed", details);
  await approve(requestId);
  const { data } = await service
    .from("vampire_feeds")
    .select("id, status, blood, size, cap, frenzied")
    .eq("character_id", fx.characterId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single<Feed>();
  if (!data) throw new Error("no feed row");
  return data;
}

async function feedRow(id: string): Promise<Feed> {
  const { data } = await service
    .from("vampire_feeds")
    .select("id, status, blood, size, cap, frenzied")
    .eq("id", id)
    .single<Feed>();
  if (!data) throw new Error("no feed row");
  return data;
}

async function participant(id: string) {
  const { data } = await service
    .from("encounter_participants")
    .select("hp_current, exhaustion")
    .eq("id", id)
    .single<{ hp_current: number; exhaustion: number }>();
  return data;
}

async function setNpc(values: { size?: string | null; hp_current?: number; exhaustion?: number }) {
  const { error } = await service
    .from("encounter_participants")
    .update(values)
    .eq("id", fx.npcParticipantId);
  if (error) throw error;
}

async function clear() {
  await service.from("vampire_feeds").delete().eq("campaign_id", fx.campaignId);
  await service.from("ability_requests").delete().eq("campaign_id", fx.campaignId);
  for (const t of ["campaign_addons", "campaign_abilities", "campaign_meters"] as const) {
    await service.from(t).delete().eq("campaign_id", fx.campaignId);
  }
}

async function readIds() {
  const { data: meters } = await service
    .from("campaign_meters")
    .select("id, addon_key")
    .eq("campaign_id", fx.campaignId);
  const { data: abilities } = await service
    .from("campaign_abilities")
    .select("id, addon_key")
    .eq("campaign_id", fx.campaignId);
  for (const r of [...(meters ?? []), ...(abilities ?? [])]) ids[r.addon_key ?? ""] = r.id;
}

async function join(characterId: string) {
  const { error } = await dm.rpc("set_addon_member", {
    p_campaign_id: fx.campaignId,
    p_addon_id: ADDON,
    p_character_id: characterId,
    p_member: true,
  });
  if (error) throw error;
}

beforeAll(async () => {
  fx = await setupRlsFixture();
  [dm, player, outsider] = await Promise.all([
    signedIn(USERS.dm),
    signedIn(USERS.player1),
    signedIn(USERS.player2),
  ]);
  const { data: ch } = await service
    .from("characters")
    .insert({
      campaign_id: fx.campaignId,
      owner_id: USERS.dm.id,
      name: "Corin Testvale",
      class: "Rogue",
      species: "Human",
      background: "Criminal",
      level: 3,
      status: "active",
      hp_max: 20,
      hp_current: 20,
      ac: 14,
      size: "Medium",
    })
    .select("id")
    .single<{ id: string }>();
  const { data: p } = await service
    .from("encounter_participants")
    .insert({
      encounter_id: fx.encounterId,
      character_id: ch?.id,
      is_player: true,
      name: "Corin Testvale",
      hp_current: 20,
      hp_max: 20,
      ac: 14,
      initiative_order: 3,
      initiative_score: 5,
    })
    .select("id")
    .single<{ id: string }>();
  corin = { characterId: ch?.id ?? "", participantId: p?.id ?? "" };
});

afterAll(async () => {
  await clear();
  await teardownRlsFixture();
});

beforeEach(async () => {
  await clear();
  const { error } = await dm.rpc("enable_addon", {
    p_campaign_id: fx.campaignId,
    p_addon_id: ADDON,
    p_bundle: BUNDLE,
  });
  if (error) throw error;
  await readIds();
  await join(fx.characterId);
  await setMeter("hunger", 4);
  await setNpc({ size: "Medium", hp_current: 7, exhaustion: 0 });
  await service
    .from("characters")
    .update({ hp_current: 20, exhaustion: 0, death_save_failures: 0 })
    .eq("id", corin.characterId);
});

describe("feeding (R5)", () => {
  it("R5: the inbox shows the database's own summary of the victim", async () => {
    const { details } = await use("feed", { participant: fx.npcParticipantId, summary: "a lie" });
    expect(details.summary).toBe("on Test Goblin (Medium, up to 2 Hunger)");
  });

  it("R5: an approved feed takes 1 Hunger and gives the victim 1 Exhaustion", async () => {
    const feed = await feedOn({ participant: fx.npcParticipantId });
    expect(feed).toMatchObject({ status: "light", size: "Medium", cap: 2 });
    expect(await meter("hunger")).toBe(3);
    expect((await participant(fx.npcParticipantId))?.exhaustion).toBe(1);
  });

  it("R5: drinking deep takes the rest of the size's limit and drops the victim to 0 HP", async () => {
    await setNpc({ size: "Large" });
    const feed = await feedOn({ participant: fx.npcParticipantId });
    const { error } = await player.rpc("feed_deep", { p_feed_id: feed.id });
    expect(error).toBeNull();
    expect(await meter("hunger")).toBe(1);
    expect((await participant(fx.npcParticipantId))?.hp_current).toBe(0);
    expect((await feedRow(feed.id)).status).toBe("deep");
  });

  it("R5: a Small victim gives a light feed only", async () => {
    await setNpc({ size: "Small" });
    const feed = await feedOn({ participant: fx.npcParticipantId });
    expect(feed.status).toBe("done");
    expect((await player.rpc("feed_deep", { p_feed_id: feed.id })).error?.code).toBe("22023");
  });

  it("R5: a combatant with no size takes the size the player gave", async () => {
    await setNpc({ size: null });
    const { details } = await use("feed", { participant: fx.npcParticipantId, size: "Small" });
    expect(details.summary).toBe("on Test Goblin (Small, light only)");
  });

  it("R5: a character victim's sheet takes the Exhaustion", async () => {
    await feedOn({ participant: corin.participantId });
    const { data } = await service
      .from("characters")
      .select("exhaustion")
      .eq("id", corin.characterId)
      .single<{ exhaustion: number }>();
    expect(data?.exhaustion).toBe(1);
  });

  it("R5: outside an encounter only Hunger changes", async () => {
    const feed = await feedOn({ name: "A city guard", size: "Medium" });
    expect(feed.status).toBe("light");
    expect(await meter("hunger")).toBe(3);
    await player.rpc("feed_deep", { p_feed_id: feed.id });
    expect(await meter("hunger")).toBe(2);
    expect((await participant(fx.npcParticipantId))?.hp_current).toBe(7);
  });

  it("R5: refused at Hunger 0, on oneself, on a victim at 0 HP and on a bad size", async () => {
    const tryFeed = (details: Record<string, Json>) =>
      player.rpc("use_ability", {
        p_ability_id: ids.feed ?? "",
        p_character_id: fx.characterId,
        p_details: details,
      });
    expect((await tryFeed({ participant: fx.playerParticipantId })).error?.code).toBe("22023");
    expect((await tryFeed({ name: "Guard", size: "Enormous" })).error?.code).toBe("22023");
    await setNpc({ hp_current: 0 });
    expect((await tryFeed({ participant: fx.npcParticipantId })).error?.code).toBe("22023");
    await setMeter("hunger", 0);
    expect((await tryFeed({ name: "Guard", size: "Medium" })).error?.code).toBe("22023");
  });
});

describe("stopping (R6)", () => {
  it("R6: stopping ends the feed and leaves the victim's HP", async () => {
    const feed = await feedOn({ participant: fx.npcParticipantId });
    expect((await player.rpc("feed_stop", { p_feed_id: feed.id })).error).toBeNull();
    expect((await feedRow(feed.id)).status).toBe("done");
    expect((await participant(fx.npcParticipantId))?.hp_current).toBe(7);
    expect((await player.rpc("feed_deep", { p_feed_id: feed.id })).error?.code).toBe("22023");
  });

  it("R6: a frenzied vampire can't stop, and the feed ends the frenzy", async () => {
    await setMeter("frenzy", 1);
    const feed = await feedOn({ participant: fx.npcParticipantId });
    expect(feed.frenzied).toBe(true);
    expect((await player.rpc("feed_stop", { p_feed_id: feed.id })).error?.code).toBe("22023");
    await player.rpc("feed_deep", { p_feed_id: feed.id });
    expect(await meter("frenzy")).toBe(0);
  });

  it("R6: only the vampire's owner or the DM goes on with a feed", async () => {
    const feed = await feedOn({ participant: fx.npcParticipantId });
    expect((await outsider.rpc("feed_deep", { p_feed_id: feed.id })).error?.code).toBe("42501");
    expect((await dm.rpc("feed_stop", { p_feed_id: feed.id })).error).toBeNull();
  });
});

describe("siring (R7)", () => {
  async function deepOnCorin() {
    const feed = await feedOn({ participant: corin.participantId });
    await player.rpc("feed_deep", { p_feed_id: feed.id });
    const { requestId, details } = await use("blood", { feed: feed.id });
    expect(details.summary).toBe("on Corin Testvale");
    await approve(requestId);
    return feed;
  }

  it("R7: blood needs a deep feed whose victim is still at 0 HP", async () => {
    const feed = await feedOn({ participant: fx.npcParticipantId });
    const tryBlood = () =>
      player.rpc("use_ability", {
        p_ability_id: ids.blood ?? "",
        p_character_id: fx.characterId,
        p_details: { feed: feed.id },
      });
    expect((await tryBlood()).error?.code).toBe("22023");
    await player.rpc("feed_deep", { p_feed_id: feed.id });
    expect((await tryBlood()).error).toBeNull();
    await setNpc({ hp_current: 3 });
    await service.from("ability_requests").delete().eq("campaign_id", fx.campaignId);
    expect((await tryBlood()).error?.code).toBe("22023");
  });

  it("R7: a sired character the DM marks died rises as a vampire", async () => {
    const feed = await deepOnCorin();
    expect((await feedRow(feed.id)).blood).toBe("given");
    expect(
      (await player.rpc("feed_blood_outcome", { p_feed_id: feed.id, p_died: true })).error?.code,
    ).toBe("42501");
    expect(
      (await dm.rpc("feed_blood_outcome", { p_feed_id: feed.id, p_died: true })).error,
    ).toBeNull();
    expect((await feedRow(feed.id)).blood).toBe("risen");
    expect(await isVampire(corin.characterId)).toBe(true);
  });

  it("R7: a sired character's third failed death save turns them", async () => {
    const feed = await deepOnCorin();
    await service
      .from("characters")
      .update({ death_save_failures: 3 })
      .eq("id", corin.characterId);
    expect((await feedRow(feed.id)).blood).toBe("risen");
    expect(await isVampire(corin.characterId)).toBe(true);
  });

  it("R7: a victim who lives stays as they were", async () => {
    const feed = await deepOnCorin();
    await dm.rpc("feed_blood_outcome", { p_feed_id: feed.id, p_died: false });
    expect((await feedRow(feed.id)).blood).toBe("lived");
    expect(await isVampire(corin.characterId)).toBe(false);
  });
});

describe("bundle updates (decision 0083)", () => {
  it("R5: a sync adds missing meters, and new member rows take the current members", async () => {
    await service.from("campaign_abilities").delete().eq("id", ids.feed ?? "");
    await service.from("campaign_meters").delete().eq("id", ids.frenzy ?? "");
    const { error } = await dm.rpc("sync_addon_bundle", {
      p_campaign_id: fx.campaignId,
      p_addon_id: ADDON,
      p_bundle: BUNDLE,
    });
    expect(error).toBeNull();
    const { data: feed } = await service
      .from("campaign_abilities")
      .select("character_ids, effect")
      .eq("campaign_id", fx.campaignId)
      .eq("addon_key", "feed")
      .single<{ character_ids: string[]; effect: string }>();
    expect(feed).toEqual({ character_ids: [fx.characterId], effect: "feed" });
    const { data: frenzy } = await service
      .from("campaign_meters")
      .select("character_ids")
      .eq("campaign_id", fx.campaignId)
      .eq("addon_key", "frenzy")
      .single<{ character_ids: string[] }>();
    expect(frenzy?.character_ids).toEqual([fx.characterId]);
  });
});
