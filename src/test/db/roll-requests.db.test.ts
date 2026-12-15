import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { service, signedIn, USERS, type Client } from "./clients";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/**
 * DM roll requests (R20, R21, R23, R24; decision 0042).
 *
 * Only the campaign's DM asks or closes. A player answers only for their
 * own character, once, while the request is open. A hidden DC never reaches
 * a player; the answer lands in the roll log.
 */

let fx: RlsFixture;
let dm: Client;
let player: Client;
let outsider: Client;

async function ask(over: Record<string, unknown> = {}) {
  const { data, error } = await dm.rpc("request_roll", {
    p_campaign_id: fx.campaignId,
    p_character_ids: [fx.characterId],
    p_kind: "save",
    p_ability: "wisdom",
    p_dc: 15,
    ...over,
  });
  if (error) throw error;
  return data;
}

async function targetId(requestId: string) {
  const { data } = await service
    .from("roll_request_targets")
    .select("id")
    .eq("request_id", requestId)
    .single<{ id: string }>();
  return data?.id ?? "";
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
  await service.from("roll_requests").delete().eq("campaign_id", fx.campaignId);
  await teardownRlsFixture();
});

beforeEach(async () => {
  await service.from("roll_requests").delete().eq("campaign_id", fx.campaignId);
});

describe("asking (R20, R24)", () => {
  it("R24: only the campaign's DM asks", async () => {
    for (const who of [player, outsider]) {
      const { error } = await who.rpc("request_roll", {
        p_campaign_id: fx.campaignId,
        p_character_ids: [fx.characterId],
        p_kind: "check",
        p_ability: "strength",
      });
      expect(error?.code).toBe("42501");
    }
  });

  it("R20: one target row per character, waiting", async () => {
    const id = await ask();
    const { data } = await service
      .from("roll_request_targets")
      .select("character_id, status")
      .eq("request_id", id);
    expect(data).toEqual([{ character_id: fx.characterId, status: "waiting" }]);
  });

  it("R20: a request names what to roll, and custom dice are checked", async () => {
    const { error: noAbility } = await dm.rpc("request_roll", {
      p_campaign_id: fx.campaignId,
      p_character_ids: [fx.characterId],
      p_kind: "save",
    });
    expect(noAbility?.code).toBe("22023");
    const { error: badDice } = await dm.rpc("request_roll", {
      p_campaign_id: fx.campaignId,
      p_character_ids: [fx.characterId],
      p_kind: "custom",
      p_dice: "lots",
    });
    expect(badDice?.code).toBe("22023");
    expect(
      await ask({ p_kind: "custom", p_ability: null, p_dice: "2d6+1" }),
    ).toBeTruthy();
  });

  it("R20: characters from another campaign can't be asked", async () => {
    // A real character, in another campaign.
    const { data: camp } = await service
      .from("campaigns")
      .insert({ name: "Elsewhere campaign", created_by: USERS.player2.id })
      .select("id")
      .single<{ id: string }>();
    const { data: other, error: made } = await service
      .from("characters")
      .insert({
        campaign_id: camp?.id ?? "",
        name: "Elsewhere",
        owner_id: USERS.player2.id,
        class: "Fighter",
        species: "Human",
        background: "Soldier",
      })
      .select("id")
      .single<{ id: string }>();
    const { error } = await dm.rpc("request_roll", {
      p_campaign_id: fx.campaignId,
      p_character_ids: [other?.id ?? ""],
      p_kind: "check",
      p_ability: "strength",
    });
    await service
      .from("campaigns")
      .delete()
      .eq("id", camp?.id ?? "");
    expect(made).toBeNull();
    expect(error?.code).toBe("22023");
  });
});

describe("seeing (R21, R23)", () => {
  it("R21: the asked player sees the request; an outsider doesn't", async () => {
    const id = await ask();
    const mine = await player.from("roll_requests").select("id").eq("id", id);
    expect(mine.data).toHaveLength(1);
    const theirs = await outsider.from("roll_requests").select("id").eq("id", id);
    expect(theirs.data).toHaveLength(0);
  });

  it("R23: a hidden DC never reaches the player; a shown one does", async () => {
    const hidden = await ask();
    const a = await player
      .from("roll_request_dcs")
      .select("dc")
      .eq("request_id", hidden);
    expect(a.data).toEqual([]);
    const dmSees = await dm
      .from("roll_request_dcs")
      .select("dc")
      .eq("request_id", hidden);
    expect(dmSees.data).toEqual([{ dc: 15 }]);

    const shown = await ask({ p_show_dc: true });
    const b = await player
      .from("roll_request_dcs")
      .select("dc")
      .eq("request_id", shown);
    expect(b.data).toEqual([{ dc: 15 }]);
  });
});

describe("answering (R22, R24)", () => {
  it("R22: the owner answers once; the total and method are saved and logged", async () => {
    const id = await ask();
    const t = await targetId(id);
    const { data, error } = await player.rpc("answer_roll_request", {
      p_target_id: t,
      p_natural: 12,
      p_modifier: 3,
      p_method: "table",
    });
    expect(error).toBeNull();
    expect(data).toMatchObject({ total: 15 });
    const { data: row } = await service
      .from("roll_request_targets")
      .select("status, total, method, roll_id")
      .eq("id", t)
      .single<{
        status: string;
        total: number;
        method: string;
        roll_id: string | null;
      }>();
    expect(row).toMatchObject({ status: "answered", total: 15, method: "table" });
    const { data: logged } = await service
      .from("dice_rolls")
      .select("total, context")
      .eq("id", row?.roll_id ?? "")
      .single<{ total: number; context: { requestId: string; method: string } }>();
    expect(logged).toMatchObject({
      total: 15,
      context: { requestId: id, method: "table" },
    });

    const again = await player.rpc("answer_roll_request", {
      p_target_id: t,
      p_natural: 20,
      p_modifier: 3,
      p_method: "app",
    });
    expect(again.error?.code).toBe("40001");
  });

  it("R24: nobody else answers for the character, the DM included", async () => {
    const t = await targetId(await ask());
    for (const who of [outsider, dm]) {
      const { error } = await who.rpc("answer_roll_request", {
        p_target_id: t,
        p_natural: 10,
        p_modifier: 0,
        p_method: "app",
      });
      expect(error?.code).toBe("42501");
    }
  });

  it("R22: a face outside the dice is refused", async () => {
    const t = await targetId(await ask());
    const { error } = await player.rpc("answer_roll_request", {
      p_target_id: t,
      p_natural: 21,
      p_modifier: 0,
      p_method: "table",
    });
    expect(error?.code).toBe("22023");
  });

  it("R23, R24: only the DM closes; a closed request refuses answers", async () => {
    const id = await ask();
    const t = await targetId(id);
    const { error: notDm } = await player.rpc("close_roll_request", {
      p_request_id: id,
    });
    expect(notDm?.code).toBe("42501");
    const { error } = await dm.rpc("close_roll_request", {
      p_request_id: id,
      p_cancel: true,
    });
    expect(error).toBeNull();
    const { data } = await service
      .from("roll_requests")
      .select("status")
      .eq("id", id)
      .single<{ status: string }>();
    expect(data?.status).toBe("cancelled");
    const late = await player.rpc("answer_roll_request", {
      p_target_id: t,
      p_natural: 10,
      p_modifier: 0,
      p_method: "app",
    });
    expect(late.error?.code).toBe("40001");
  });

  it("R24: nobody writes the tables directly", async () => {
    const id = await ask();
    const t = await targetId(id);
    const upd = await player
      .from("roll_request_targets")
      .update({ total: 99, status: "answered" })
      .eq("id", t)
      .select("id");
    expect(upd.data ?? []).toHaveLength(0);
    const ins = await dm.from("roll_requests").insert({
      campaign_id: fx.campaignId,
      kind: "check",
      ability: "strength",
    });
    expect(ins.error).not.toBeNull();
  });
});
