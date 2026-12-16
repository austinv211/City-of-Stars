import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { service, signedIn, USERS, type Client } from "./clients";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/**
 * Evolution and ultimate forms (plan wild-forms-addon R5, R6; decisions
 * 0060, 0061). The engine learns three things any campaign can use: an
 * ability can need a meter value, a transforming ability carries the form
 * it applies, and an encounter's end is an event. Wild Forms' bundle is
 * built from them.
 */

const ADDON = "wild-test";
const BUNDLE = {
  meters: [
    {
      key: "evolution",
      scope: "character",
      name: "Evolution",
      max_value: 10,
      color: "gold",
    },
  ],
  abilities: [
    {
      key: "ultimate",
      name: "Ultimate form",
      who: "approval",
      slot: "bonus",
      requires_meter: "evolution",
      requires_value: 10,
      transforms: true,
    },
  ],
  triggers: [
    {
      event_kind: "encounter_ended",
      event_condition: "wild_shape",
      effect: "add",
      amount: "1",
      target_meter: "evolution",
    },
    {
      event_kind: "ability_used",
      event_ability: "ultimate",
      effect: "reset_min",
      target_meter: "evolution",
    },
  ],
};
const OWLBEAR = { transformation: { kind: "ultimate", form: "owlbear" } };

let fx: RlsFixture;
let dm: Client;
let player: Client;
let meterId: string;
let abilityId: string;

async function evolution(): Promise<number> {
  const { data } = await service
    .from("meter_values")
    .select("value")
    .eq("meter_id", meterId)
    .eq("character_id", fx.characterId)
    .maybeSingle<{ value: number }>();
  return data?.value ?? 0;
}

const setEvolution = (value: number) =>
  dm.rpc("set_meter_value", {
    p_meter_id: meterId,
    p_value: value,
    p_character_id: fx.characterId,
    p_notes: undefined,
  });

async function transformation() {
  const { data } = await service
    .from("characters")
    .select("transformation")
    .eq("id", fx.characterId)
    .single<{ transformation: { kind: string; form: string } | null }>();
  return data?.transformation ?? null;
}

const ask = (details: unknown = OWLBEAR) =>
  player.rpc("use_ability", {
    p_ability_id: abilityId,
    p_character_id: fx.characterId,
    p_details: details as never,
  });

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
});

afterAll(async () => {
  await clear();
  await service
    .from("encounters")
    .update({ status: "active" })
    .eq("id", fx.encounterId);
  await teardownRlsFixture();
});

beforeEach(async () => {
  await clear();
  await service
    .from("characters")
    .update({ transformation: null, wild_shape: null, conditions: [], hp_current: 10 })
    .eq("id", fx.characterId);
  await service
    .from("encounters")
    .update({ status: "active" })
    .eq("id", fx.encounterId);
  const { error } = await dm.rpc("enable_addon", {
    p_campaign_id: fx.campaignId,
    p_addon_id: ADDON,
    p_bundle: BUNDLE,
  });
  if (error) throw error;
  const { data: meter } = await service
    .from("campaign_meters")
    .select("id, addon_key")
    .eq("addon_id", ADDON)
    .single<{ id: string; addon_key: string }>();
  const { data: ability } = await service
    .from("campaign_abilities")
    .select("id")
    .eq("addon_id", ADDON)
    .single<{ id: string }>();
  if (!meter || !ability) throw new Error("bundle not installed");
  meterId = meter.id;
  abilityId = ability.id;
});

describe("the bundle (R5)", () => {
  it("R5: installs keys, the required value, the transform flag and the condition", async () => {
    const { data: meter } = await service
      .from("campaign_meters")
      .select("addon_key")
      .eq("id", meterId)
      .single();
    expect(meter).toEqual({ addon_key: "evolution" });
    const { data: ability } = await service
      .from("campaign_abilities")
      .select("addon_key, requires_meter_id, requires_value, transforms")
      .eq("id", abilityId)
      .single();
    expect(ability).toEqual({
      addon_key: "ultimate",
      requires_meter_id: meterId,
      requires_value: 10,
      transforms: true,
    });
    const { data: triggers } = await service
      .from("mechanic_triggers")
      .select("event_kind, event_condition")
      .eq("addon_id", ADDON)
      .order("position");
    expect(triggers).toEqual([
      { event_kind: "encounter_ended", event_condition: "wild_shape" },
      { event_kind: "ability_used", event_condition: null },
    ]);
  });
});

describe("a campaign that switched Wild Forms on before it had a bundle (R5)", () => {
  const sync = (who: Client) =>
    who.rpc("sync_addon_bundle", {
      p_campaign_id: fx.campaignId,
      p_addon_id: ADDON,
      p_bundle: BUNDLE,
    });
  const count = async () => {
    const { count: n } = await service
      .from("campaign_meters")
      .select("id", { count: "exact", head: true })
      .eq("addon_id", ADDON);
    return n;
  };

  it("R5: the DM's app installs it once, and never twice", async () => {
    await clear();
    await service.from("campaign_addons").insert({
      campaign_id: fx.campaignId,
      addon_id: ADDON,
      enabled: true,
    });
    expect((await sync(dm)).error).toBeNull();
    expect(await count()).toBe(1);
    expect((await sync(dm)).error).toBeNull();
    expect(await count()).toBe(1);
  });

  it("R5: only the DM, and only while it's on", async () => {
    await clear();
    expect((await sync(player)).error?.code).toBe("42501");
    expect((await sync(dm)).error).toBeNull();
    expect(await count()).toBe(0);
  });
});

describe("filling Evolution (R5)", () => {
  const endEncounter = () =>
    dm.from("encounters").update({ status: "completed" }).eq("id", fx.encounterId);

  it("R5: an encounter that ends with the Druid in Wild Shape adds one", async () => {
    await service
      .from("characters")
      .update({
        transformation: {
          kind: "wild_shape",
          form: "wolf",
          started_at: "2026-12-15T20:00:00Z",
          by: USERS.player1.id,
        },
      })
      .eq("id", fx.characterId);
    expect((await endEncounter()).error).toBeNull();
    expect(await evolution()).toBe(1);
  });

  it("R5: no point when the Druid ends the encounter as themselves", async () => {
    expect((await endEncounter()).error).toBeNull();
    expect(await evolution()).toBe(0);
  });

  it("R5: the DM awards points by hand", async () => {
    expect((await setEvolution(4)).error).toBeNull();
    expect(await evolution()).toBe(4);
  });
});

describe("using an ultimate form (R6)", () => {
  it("R6: below the required value, asking is refused", async () => {
    await setEvolution(9);
    const { error } = await ask();
    expect(error?.message).toMatch(/Evolution/);
  });

  it("R6: a full meter makes a request that carries the form", async () => {
    await setEvolution(10);
    const { data, error } = await ask();
    expect(error).toBeNull();
    expect(data).toMatchObject({ status: "requested" });
    const { data: req } = await service
      .from("ability_requests")
      .select("details, status")
      .eq("ability_id", abilityId)
      .single();
    expect(req).toEqual({ details: OWLBEAR, status: "open" });
    expect(await transformation()).toBeNull();
  });

  it("R6: approving applies the form and empties the meter together", async () => {
    await setEvolution(10);
    const { data } = await ask();
    const { error } = await dm.rpc("answer_ability_request", {
      p_request_id: (data as { request_id: string }).request_id,
      p_approve: true,
    });
    expect(error).toBeNull();
    expect(await transformation()).toMatchObject({
      kind: "ultimate",
      form: "owlbear",
      by: USERS.dm.id,
    });
    expect(await evolution()).toBe(0);
  });

  it("R6: approval is refused if the meter fell below since the request", async () => {
    await setEvolution(10);
    const { data } = await ask();
    await setEvolution(6);
    const { error } = await dm.rpc("answer_ability_request", {
      p_request_id: (data as { request_id: string }).request_id,
      p_approve: true,
    });
    expect(error?.message).toMatch(/Evolution/);
    expect(await transformation()).toBeNull();
  });

  it("R6: declining changes nothing", async () => {
    await setEvolution(10);
    const { data } = await ask();
    await dm.rpc("answer_ability_request", {
      p_request_id: (data as { request_id: string }).request_id,
      p_approve: false,
    });
    expect(await transformation()).toBeNull();
    expect(await evolution()).toBe(10);
  });

  it("R6: only ultimate or polymorph forms, and only on a transforming ability", async () => {
    await setEvolution(10);
    for (const bad of [
      { transformation: { kind: "wild_shape", form: "wolf" } },
      { transformation: { kind: "ultimate", form: "" } },
      { transformation: { kind: "ultimate" } },
    ]) {
      expect((await ask(bad)).error?.code).toBe("22023");
    }
    expect((await ask(null)).error?.code).toBe("22023");
  });

  it("R6: an ultimate form ends at 0 HP, like Wild Shape", async () => {
    await service
      .from("characters")
      .update({
        transformation: {
          kind: "ultimate",
          form: "owlbear",
          started_at: "2026-12-15T20:00:00Z",
          by: USERS.dm.id,
        },
      })
      .eq("id", fx.characterId);
    await player.from("characters").update({ hp_current: 0 }).eq("id", fx.characterId);
    expect(await transformation()).toBeNull();
  });
});
