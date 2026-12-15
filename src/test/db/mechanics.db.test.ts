import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { TablesInsert } from "@/types/database";
import { service, signedIn, USERS, type Client } from "./clients";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/**
 * Campaign mechanics (decisions 0026, 0035, 0036).
 *
 * Only the DM writes definitions. Meter values change only through
 * set_meter_value, use_ability, answer_ability_request and rest_mechanics,
 * which apply costs and run triggers in one transaction and log each change.
 */

let fx: RlsFixture;
let dm: Client;
let player: Client;
let outsider: Client;
let will: string;
let alignment: string;
let power: string;

async function meter(scope: "party" | "character", name: string, max: number) {
  const { data, error } = await service
    .from("campaign_meters")
    .insert({
      campaign_id: fx.campaignId,
      scope,
      name,
      color: "indigo",
      min_value: 0,
      max_value: max,
      start_value: 0,
    })
    .select("id")
    .single<{ id: string }>();
  if (error) throw error;
  return data.id;
}

async function value(meterId: string, characterId: string | null = fx.characterId) {
  let q = service.from("meter_values").select("value, notes").eq("meter_id", meterId);
  q = characterId ? q.eq("character_id", characterId) : q.is("character_id", null);
  const { data } = await q.maybeSingle<{ value: number; notes: string | null }>();
  return data?.value ?? 0;
}

async function trigger(row: Omit<TablesInsert<"mechanic_triggers">, "campaign_id">) {
  const { error } = await service
    .from("mechanic_triggers")
    .insert({ campaign_id: fx.campaignId, ...row });
  if (error) throw error;
}

beforeAll(async () => {
  fx = await setupRlsFixture();
  [dm, player, outsider] = await Promise.all([
    signedIn(USERS.dm),
    signedIn(USERS.player1),
    signedIn(USERS.player2),
  ]);
});

afterAll(async () => {
  await service.from("campaign_meters").delete().eq("campaign_id", fx.campaignId);
  await teardownRlsFixture();
});

beforeEach(async () => {
  await service.from("campaign_abilities").delete().eq("campaign_id", fx.campaignId);
  await service.from("campaign_meters").delete().eq("campaign_id", fx.campaignId);
  await service.from("mechanic_notices").delete().eq("campaign_id", fx.campaignId);
  will = await meter("character", "Will of the Void", 5);
  alignment = await meter("party", "Void Alignment", 10);
  const { data, error } = await service
    .from("campaign_abilities")
    .insert({
      campaign_id: fx.campaignId,
      name: "Void Step",
      cost_meter_id: will,
      cost_amount: 2,
      who: "approval",
      slot: "bonus",
    })
    .select("id")
    .single<{ id: string }>();
  if (error) throw error;
  power = data.id;
});

describe("definitions", () => {
  it("R7: members read definitions; only the DM writes them", async () => {
    const seen = await player
      .from("campaign_meters")
      .select("id")
      .eq("campaign_id", fx.campaignId);
    expect(seen.data).toHaveLength(2);
    const hidden = await outsider
      .from("campaign_meters")
      .select("id")
      .eq("campaign_id", fx.campaignId);
    expect(hidden.data).toHaveLength(0);

    const add = await player
      .from("campaign_meters")
      .insert({
        campaign_id: fx.campaignId,
        scope: "party",
        name: "Mine",
        color: "rose",
        max_value: 3,
      });
    expect(add.error).not.toBeNull();
    const edit = await player
      .from("campaign_meters")
      .update({ name: "Hacked" })
      .eq("id", will)
      .select("id");
    expect(edit.data ?? []).toHaveLength(0);

    const dmAdd = await dm
      .from("campaign_meters")
      .insert({
        campaign_id: fx.campaignId,
        scope: "party",
        name: "Heat",
        color: "rose",
        max_value: 3,
      })
      .select("id");
    expect(dmAdd.error).toBeNull();
  });

  it("R6: players don't see turned-off mechanics, and their values are kept", async () => {
    await dm.rpc("set_meter_value", {
      p_meter_id: will,
      p_character_id: fx.characterId,
      p_value: 3,
    });
    await dm.from("campaign_meters").update({ enabled: false }).eq("id", will);
    const seen = await player.from("campaign_meters").select("id").eq("id", will);
    expect(seen.data).toHaveLength(0);
    await dm.from("campaign_meters").update({ enabled: true }).eq("id", will);
    expect(await value(will)).toBe(3);
  });

  it("R2: a meter's range and colour are checked", async () => {
    const bad = await dm.from("campaign_meters").insert({
      campaign_id: fx.campaignId,
      scope: "party",
      name: "Upside down",
      color: "violet",
      min_value: 5,
      max_value: 1,
    });
    expect(bad.error).not.toBeNull();
  });
});

describe("values", () => {
  it("R7: players can't write meter values directly or through set_meter_value", async () => {
    const direct = await player
      .from("meter_values")
      .insert({ meter_id: will, character_id: fx.characterId, value: 5 });
    expect(direct.error).not.toBeNull();
    const rpc = await player.rpc("set_meter_value", {
      p_meter_id: will,
      p_character_id: fx.characterId,
      p_value: 1,
    });
    expect(rpc.error?.code).toBe("42501");
  });

  it("R5, R9: the DM sets a value; it clamps to the range and is logged with its cause", async () => {
    const r = await dm.rpc("set_meter_value", {
      p_meter_id: will,
      p_character_id: fx.characterId,
      p_value: 9,
      p_notes: "Touched the Shard",
    });
    expect(r.error).toBeNull();
    expect(await value(will)).toBe(5);
    const log = await service
      .from("character_audit_log")
      .select("field_name, old_value, new_value, cause")
      .eq("character_id", fx.characterId)
      .eq("field_name", "Will of the Void")
      .order("changed_at", { ascending: false })
      .limit(1)
      .single();
    expect(log.data).toMatchObject({ old_value: "0", new_value: "5", cause: "DM" });
  });

  it("R9: party meter changes go to the campaign log, which only the DM reads", async () => {
    await dm.rpc("set_meter_value", { p_meter_id: alignment, p_value: 4 });
    expect(await value(alignment, null)).toBe(4);
    const dmLog = await dm
      .from("campaign_log")
      .select("old_value, new_value, cause")
      .eq("meter_id", alignment);
    expect(dmLog.data?.at(-1)).toMatchObject({
      old_value: 0,
      new_value: 4,
      cause: "DM",
    });
    const playerLog = await player
      .from("campaign_log")
      .select("id")
      .eq("meter_id", alignment);
    expect(playerLog.data).toHaveLength(0);
  });
});

describe("abilities", () => {
  it("R4, R7: a player's use of an approval ability opens a request and changes nothing", async () => {
    const r = await player.rpc("use_ability", {
      p_ability_id: power,
      p_character_id: fx.characterId,
    });
    expect(r.error).toBeNull();
    expect(r.data).toMatchObject({ status: "requested" });
    expect(await value(will)).toBe(0);
    const open = await dm
      .from("ability_requests")
      .select("status")
      .eq("ability_id", power);
    expect(open.data?.at(0)?.status).toBe("open");
  });

  it("R5, R7: approving applies the cost, once, in one step", async () => {
    const r = await player.rpc("use_ability", {
      p_ability_id: power,
      p_character_id: fx.characterId,
    });
    const id = (r.data as { request_id: string }).request_id;
    const refused = await player.rpc("answer_ability_request", {
      p_request_id: id,
      p_approve: true,
    });
    expect(refused.error?.code).toBe("42501");
    const ok = await dm.rpc("answer_ability_request", {
      p_request_id: id,
      p_approve: true,
    });
    expect(ok.error).toBeNull();
    expect(await value(will)).toBe(2);
    const again = await dm.rpc("answer_ability_request", {
      p_request_id: id,
      p_approve: true,
    });
    expect(again.error).not.toBeNull();
    expect(await value(will)).toBe(2);
  });

  it("R7: declining changes nothing", async () => {
    const r = await player.rpc("use_ability", {
      p_ability_id: power,
      p_character_id: fx.characterId,
    });
    const id = (r.data as { request_id: string }).request_id;
    await dm.rpc("answer_ability_request", { p_request_id: id, p_approve: false });
    expect(await value(will)).toBe(0);
  });

  it("R4: who is enforced -- DM only, player, and other people's characters", async () => {
    await service.from("campaign_abilities").update({ who: "dm" }).eq("id", power);
    const dmOnly = await player.rpc("use_ability", {
      p_ability_id: power,
      p_character_id: fx.characterId,
    });
    expect(dmOnly.error?.code).toBe("42501");

    await service.from("campaign_abilities").update({ who: "player" }).eq("id", power);
    const free = await player.rpc("use_ability", {
      p_ability_id: power,
      p_character_id: fx.characterId,
    });
    expect(free.data).toMatchObject({ status: "applied" });
    expect(await value(will)).toBe(2);

    const notMine = await outsider.rpc("use_ability", {
      p_ability_id: power,
      p_character_id: fx.characterId,
    });
    expect(notMine.error?.code).toBe("42501");
  });

  it("R7: the DM uses any ability for a character directly", async () => {
    const r = await dm.rpc("use_ability", {
      p_ability_id: power,
      p_character_id: fx.characterId,
    });
    expect(r.data).toMatchObject({ status: "applied" });
    expect(await value(will)).toBe(2);
  });

  it("R4: an ability for chosen characters refuses anyone else", async () => {
    await service
      .from("campaign_abilities")
      .update({ all_characters: false, character_ids: [] })
      .eq("id", power);
    const r = await dm.rpc("use_ability", {
      p_ability_id: power,
      p_character_id: fx.characterId,
    });
    expect(r.error?.code).toBe("22023");
  });

  it("R6: a turned-off ability can't be used", async () => {
    await service.from("campaign_abilities").update({ enabled: false }).eq("id", power);
    const r = await dm.rpc("use_ability", {
      p_ability_id: power,
      p_character_id: fx.characterId,
    });
    expect(r.error?.code).toBe("22023");
  });
});

describe("triggers", () => {
  it("R5: reaching a value adds to a party meter and notifies the DM", async () => {
    await trigger({
      event_kind: "meter_reaches",
      event_meter_id: will,
      event_value: 5,
      effect: "add",
      amount: "1",
      target: "party",
      target_meter_id: alignment,
    });
    await trigger({
      event_kind: "meter_reaches",
      event_meter_id: will,
      event_value: 5,
      effect: "notify",
      message: "loses control for 1 turn",
      target: "same",
    });
    await dm.rpc("set_meter_value", {
      p_meter_id: will,
      p_character_id: fx.characterId,
      p_value: 4,
    });
    expect(await value(alignment, null)).toBe(0);
    await dm.rpc("set_meter_value", {
      p_meter_id: will,
      p_character_id: fx.characterId,
      p_value: 5,
    });
    expect(await value(alignment, null)).toBe(1);
    const notes = await dm
      .from("mechanic_notices")
      .select("message")
      .eq("campaign_id", fx.campaignId);
    expect(notes.data?.map((n) => n.message)).toEqual([
      expect.stringContaining("loses control for 1 turn"),
    ]);
    const playerNotes = await player
      .from("mechanic_notices")
      .select("id")
      .eq("campaign_id", fx.campaignId);
    expect(playerNotes.data).toHaveLength(0);
  });

  it("R5: a chain that feeds itself fires each trigger once per event", async () => {
    await trigger({
      event_kind: "meter_reaches",
      event_meter_id: alignment,
      event_value: 1,
      effect: "add",
      amount: "1",
      target: "party",
      target_meter_id: alignment,
    });
    await dm.rpc("set_meter_value", { p_meter_id: alignment, p_value: 1 });
    expect(await value(alignment, null)).toBe(2);
  });

  it("R5: rests roll dice down, clamped at the minimum", async () => {
    await trigger({
      event_kind: "long_rest",
      effect: "subtract",
      amount: "1d6",
      target: "same",
      target_meter_id: will,
    });
    await dm.rpc("set_meter_value", {
      p_meter_id: will,
      p_character_id: fx.characterId,
      p_value: 5,
    });
    const r = await player.rpc("rest_mechanics", {
      p_character_id: fx.characterId,
      p_kind: "long",
    });
    expect(r.error).toBeNull();
    const after = await value(will);
    expect(after).toBeGreaterThanOrEqual(0);
    expect(after).toBeLessThanOrEqual(4);
    const outsiderRest = await outsider.rpc("rest_mechanics", {
      p_character_id: fx.characterId,
      p_kind: "long",
    });
    expect(outsiderRest.error?.code).toBe("42501");
  });

  it("R5: an effect on every character's meter reaches each character in the campaign", async () => {
    await trigger({
      event_kind: "ability_used",
      event_ability_id: power,
      effect: "add",
      amount: "3",
      target: "all",
      target_meter_id: will,
    });
    await dm.rpc("use_ability", {
      p_ability_id: power,
      p_character_id: fx.characterId,
    });
    expect(await value(will)).toBe(5);
  });
});
