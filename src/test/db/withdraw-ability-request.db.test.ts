import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { service, signedIn, USERS, type Client } from "./clients";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/** Plan withdraw-ability-request (#60); decision 0097. */

let fx: RlsFixture;
let dm: Client;
let player: Client;
let other: Client;
let power: string;

async function ask(): Promise<string> {
  const r = await player.rpc("use_ability", {
    p_ability_id: power,
    p_character_id: fx.characterId,
  });
  if (r.error) throw r.error;
  return (r.data as { request_id: string }).request_id;
}

async function status(id: string) {
  const { data } = await service
    .from("ability_requests")
    .select("status")
    .eq("id", id)
    .single<{ status: string }>();
  return data?.status;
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
  await service.from("campaign_abilities").delete().eq("campaign_id", fx.campaignId);
  await teardownRlsFixture();
});

beforeEach(async () => {
  await service.from("campaign_abilities").delete().eq("campaign_id", fx.campaignId);
  const { data, error } = await service
    .from("campaign_abilities")
    .insert({ campaign_id: fx.campaignId, name: "Blood Rite", who: "approval" })
    .select("id")
    .single<{ id: string }>();
  if (error) throw error;
  power = data.id;
});

describe("withdraw_ability_request", () => {
  it("R1: the character's player withdraws their open request, and the DM can't then answer it", async () => {
    const id = await ask();
    const r = await player.rpc("withdraw_ability_request", { p_request_id: id });
    expect(r.error).toBeNull();
    expect(await status(id)).toBe("withdrawn");
    const late = await dm.rpc("answer_ability_request", {
      p_request_id: id,
      p_approve: true,
    });
    expect(late.error).not.toBeNull();
  });

  it("R2: the DM and other players can't withdraw it", async () => {
    const id = await ask();
    for (const who of [dm, other]) {
      const r = await who.rpc("withdraw_ability_request", { p_request_id: id });
      expect(r.error?.code).toBe("42501");
    }
    expect(await status(id)).toBe("open");
  });

  it("R2: an answered request can't be withdrawn", async () => {
    const id = await ask();
    await dm.rpc("answer_ability_request", { p_request_id: id, p_approve: false });
    const r = await player.rpc("withdraw_ability_request", { p_request_id: id });
    expect(r.error).not.toBeNull();
    expect(await status(id)).toBe("declined");
  });
});
