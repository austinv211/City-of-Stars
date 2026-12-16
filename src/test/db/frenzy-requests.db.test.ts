import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { service, signedIn, USERS, type Client } from "./clients";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/**
 * Roll requests that carry what a failure does, and a key that sends them
 * once (Crimson Thirst R3, R4; decision 0081).
 */

const ADDON = "frenzy-test";
const BUNDLE = {
  meters: [
    {
      key: "frenzy",
      scope: "character",
      name: "Frenzy",
      min_value: 0,
      max_value: 1,
      start_value: 0,
      members: true,
    },
  ],
  abilities: [],
  triggers: [],
};

let fx: RlsFixture;
let dm: Client;
let player: Client;
let meterId: string;

async function ask(over: Record<string, unknown> = {}) {
  return dm.rpc("request_roll", {
    p_campaign_id: fx.campaignId,
    p_character_ids: [fx.characterId],
    p_kind: "save",
    p_ability: "wisdom",
    p_dc: 15,
    p_on_fail: { meter_id: meterId, value: 1 },
    ...over,
  });
}

async function answer(requestId: string, natural: number, modifier = 0) {
  const { data } = await service
    .from("roll_request_targets")
    .select("id")
    .eq("request_id", requestId)
    .single<{ id: string }>();
  const { error } = await player.rpc("answer_roll_request", {
    p_target_id: data?.id ?? "",
    p_natural: natural,
    p_modifier: modifier,
    p_method: "app",
  });
  if (error) throw error;
}

async function frenzy(): Promise<number> {
  const { data } = await service
    .from("meter_values")
    .select("value")
    .eq("meter_id", meterId)
    .eq("character_id", fx.characterId)
    .maybeSingle<{ value: number }>();
  return data?.value ?? 0;
}

async function clear() {
  await service.from("roll_requests").delete().eq("campaign_id", fx.campaignId);
  for (const t of ["campaign_addons", "campaign_meters", "addon_notices"] as const) {
    await service.from(t).delete().eq("campaign_id", fx.campaignId);
  }
}

beforeAll(async () => {
  fx = await setupRlsFixture();
  [dm, player] = await Promise.all([signedIn(USERS.dm), signedIn(USERS.player1)]);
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
  const { data } = await service
    .from("campaign_meters")
    .select("id")
    .eq("campaign_id", fx.campaignId)
    .single<{ id: string }>();
  meterId = data?.id ?? "";
  await dm.rpc("set_addon_member", {
    p_campaign_id: fx.campaignId,
    p_addon_id: ADDON,
    p_character_id: fx.characterId,
    p_member: true,
  });
});

describe("a failure's effect (R3, R4)", () => {
  it("R4: a total under the DC sets the meter for the character", async () => {
    const { data: id, error } = await ask();
    expect(error).toBeNull();
    await answer(id ?? "", 9, 2);
    expect(await frenzy()).toBe(1);
  });

  it("R3: meeting the DC leaves the meter alone", async () => {
    const { data: id } = await ask();
    await answer(id ?? "", 13, 2);
    expect(await frenzy()).toBe(0);
  });

  it("R4: the effect needs a DC and a character meter of the campaign", async () => {
    expect((await ask({ p_dc: null })).error?.code).toBe("22023");
    expect(
      (await ask({ p_on_fail: { meter_id: fx.campaignId, value: 1 } })).error?.code,
    ).toBe("22023");
    expect((await ask({ p_on_fail: { meter_id: meterId } })).error?.code).toBe("22023");
  });

  it("R4: a character the meter no longer applies to is left alone", async () => {
    const { data: id } = await ask();
    await dm.rpc("set_addon_member", {
      p_campaign_id: fx.campaignId,
      p_addon_id: ADDON,
      p_character_id: fx.characterId,
      p_member: false,
    });
    await answer(id ?? "", 2);
    expect(await frenzy()).toBe(0);
  });
});

describe("sending once (R3)", () => {
  it("R3: asking again with a used key returns the first request and sends nothing", async () => {
    const [a, b] = await Promise.all([
      ask({ p_key: "turn:1" }),
      ask({ p_key: "turn:1" }),
    ]);
    expect(a.error).toBeNull();
    expect(b.error).toBeNull();
    expect(a.data).toBe(b.data);
    const { count } = await service
      .from("roll_requests")
      .select("id", { count: "exact", head: true })
      .eq("campaign_id", fx.campaignId);
    expect(count).toBe(1);
    const other = await ask({ p_key: "turn:2" });
    expect(other.data).not.toBe(a.data);
  });

  it("R3: a key still needs the DM", async () => {
    const { error } = await player.rpc("request_roll", {
      p_campaign_id: fx.campaignId,
      p_character_ids: [fx.characterId],
      p_kind: "save",
      p_ability: "wisdom",
      p_key: "turn:1",
    });
    expect(error?.code).toBe("42501");
  });
});
