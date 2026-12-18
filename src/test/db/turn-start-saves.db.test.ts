import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { service, signedIn, USERS, type Client } from "./clients";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/**
 * Turn-start saves from the database (plan frenzy-save-from-database;
 * #57, decision 0098): an add-on's `turn_started` trigger asks a save when
 * a combatant's turn begins, with no DM screen involved.
 */

const ADDON = "turn-save-test";
const meter = (key: string, name: string, max: number) => ({
  key,
  scope: "character",
  name,
  min_value: 0,
  max_value: max,
  start_value: 0,
  members: true,
});
const SAVE = {
  key: "frenzy",
  event_kind: "turn_started",
  event_meter: "hunger",
  event_value: 5,
  effect: "request_save",
  save_ability: "wisdom",
  save_dc: 15,
  amount: "1",
  target_meter: "frenzy",
  message: "Frenzy check",
};
const BUNDLE = {
  meters: [meter("hunger", "Hunger", 5), meter("frenzy", "Frenzy", 1)],
  abilities: [],
  triggers: [SAVE],
};

let fx: RlsFixture;
let dm: Client;
let player: Client;
let hunger: string;
let frenzy: string;

async function meterId(key: string) {
  const { data } = await service
    .from("campaign_meters")
    .select("id")
    .eq("campaign_id", fx.campaignId)
    .eq("addon_key", key)
    .single<{ id: string }>();
  return data?.id ?? "";
}

async function set(id: string, value: number) {
  const { error } = await dm.rpc("set_meter_value", {
    p_meter_id: id,
    p_value: value,
    p_character_id: fx.characterId,
  });
  if (error) throw error;
}

/** Moves the turn to the NPC, then to the player's combatant in `round`. */
async function playersTurn(round = 1) {
  await service
    .from("encounters")
    .update({ current_participant_id: fx.npcParticipantId, round })
    .eq("id", fx.encounterId);
  await service
    .from("encounters")
    .update({ current_participant_id: fx.playerParticipantId })
    .eq("id", fx.encounterId);
}

async function saves() {
  const { data } = await service
    .from("roll_requests")
    .select(
      "id, kind, ability, on_fail, request_key, encounter_id, roll_request_dcs(dc), roll_request_targets(character_id)",
    )
    .eq("campaign_id", fx.campaignId);
  return data ?? [];
}

async function clear() {
  await service.from("roll_requests").delete().eq("campaign_id", fx.campaignId);
  for (const t of [
    "campaign_addons",
    "mechanic_triggers",
    "campaign_meters",
    "addon_notices",
  ] as const) {
    await service.from(t).delete().eq("campaign_id", fx.campaignId);
  }
}

async function enable(bundle: typeof BUNDLE = BUNDLE) {
  const { error } = await dm.rpc("enable_addon", {
    p_campaign_id: fx.campaignId,
    p_addon_id: ADDON,
    p_bundle: bundle,
  });
  if (error) throw error;
  hunger = await meterId("hunger");
  frenzy = await meterId("frenzy");
  await dm.rpc("set_addon_member", {
    p_campaign_id: fx.campaignId,
    p_addon_id: ADDON,
    p_character_id: fx.characterId,
    p_member: true,
  });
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
});

describe("turn_started saves", () => {
  it("R1-R3: at Hunger 5 the turn asks a Wisdom save once, keyed to the turn", async () => {
    await enable();
    await set(hunger, 5);
    await playersTurn(3);
    await service
      .from("encounters")
      .update({ current_participant_id: fx.playerParticipantId })
      .eq("id", fx.encounterId);
    const sent = await saves();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      kind: "save",
      ability: "wisdom",
      encounter_id: fx.encounterId,
      on_fail: { meter_id: frenzy, value: 1 },
      request_key: `frenzy:${fx.encounterId}:3:${fx.playerParticipantId}`,
      roll_request_dcs: { dc: 15 },
      roll_request_targets: [{ character_id: fx.characterId }],
    });
  });

  it("R1, R2: below 5, already frenzied, or not a member: no save", async () => {
    await enable();
    await set(hunger, 4);
    await playersTurn(1);
    await set(hunger, 5);
    await set(frenzy, 1);
    await playersTurn(2);
    await set(frenzy, 0);
    await dm.rpc("set_addon_member", {
      p_campaign_id: fx.campaignId,
      p_addon_id: ADDON,
      p_character_id: fx.characterId,
      p_member: false,
    });
    await playersTurn(3);
    expect(await saves()).toHaveLength(0);
  });

  it("R1: the DM's Next turn asks it too, and the player sees the request", async () => {
    await enable();
    await set(hunger, 5);
    await service
      .from("encounters")
      .update({ current_participant_id: fx.npcParticipantId, round: 1 })
      .eq("id", fx.encounterId);
    let guard = 0;
    while ((await saves()).length === 0 && guard++ < 4) {
      const { error } = await dm.rpc("advance_encounter_turn", {
        p_encounter_id: fx.encounterId,
      });
      expect(error).toBeNull();
    }
    const mine = await player
      .from("roll_request_targets")
      .select("id")
      .eq("character_id", fx.characterId);
    expect(mine.data).toHaveLength(1);
  });

  it("R3: an older app sending the same key adds nothing", async () => {
    await enable();
    await set(hunger, 5);
    await playersTurn(2);
    const again = await dm.rpc("request_roll", {
      p_campaign_id: fx.campaignId,
      p_character_ids: [fx.characterId],
      p_kind: "save",
      p_ability: "wisdom",
      p_dc: 15,
      p_on_fail: { meter_id: frenzy, value: 1 },
      p_key: `frenzy:${fx.encounterId}:2:${fx.playerParticipantId}`,
    });
    expect(again.error).toBeNull();
    expect(await saves()).toHaveLength(1);
  });

  it("R4: sync adds the keyed trigger to a campaign installed without it, once", async () => {
    await enable({ ...BUNDLE, triggers: [] as (typeof SAVE)[] });
    for (let i = 0; i < 2; i++) {
      const { error } = await dm.rpc("sync_addon_bundle", {
        p_campaign_id: fx.campaignId,
        p_addon_id: ADDON,
        p_bundle: BUNDLE,
      });
      expect(error).toBeNull();
    }
    const { data } = await service
      .from("mechanic_triggers")
      .select("addon_key, event_meter_id, target_meter_id, save_dc")
      .eq("campaign_id", fx.campaignId);
    expect(data).toEqual([
      {
        addon_key: "frenzy",
        event_meter_id: hunger,
        target_meter_id: frenzy,
        save_dc: 15,
      },
    ]);
  });
});
