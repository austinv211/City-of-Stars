import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { service, signedIn, USERS, type Client } from "./clients";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/**
 * The City of Stars Void recreated as campaign mechanics (R10, decisions
 * 0027, 0035). The migration runs setup_void_mechanics for that campaign;
 * here it runs on the test campaign with Void values seeded the old way.
 */

let fx: RlsFixture;
let dm: Client;
let player: Client;

beforeAll(async () => {
  fx = await setupRlsFixture();
  [dm, player] = await Promise.all([signedIn(USERS.dm), signedIn(USERS.player1)]);
});

afterAll(async () => {
  await service.from("campaign_meters").delete().eq("campaign_id", fx.campaignId);
  await service.from("campaign_abilities").delete().eq("campaign_id", fx.campaignId);
  await teardownRlsFixture();
});

beforeEach(async () => {
  await service.from("campaign_abilities").delete().eq("campaign_id", fx.campaignId);
  await service.from("campaign_meters").delete().eq("campaign_id", fx.campaignId);
  await service
    .from("characters")
    .update({ will_of_void: 3, will_of_void_notes: "Heard the static" })
    .eq("id", fx.characterId);
  await service
    .from("party_stats")
    .upsert(
      { campaign_id: fx.campaignId, void_alignment: 6, stats: {} },
      { onConflict: "campaign_id" },
    );
  const r = await service.rpc("setup_void_mechanics", { p_campaign_id: fx.campaignId });
  if (r.error) throw r.error;
});

async function meterId(name: string) {
  const { data } = await service
    .from("campaign_meters")
    .select("id, color, min_value, max_value, scope")
    .eq("campaign_id", fx.campaignId)
    .eq("name", name)
    .single();
  return data;
}

describe("setup_void_mechanics", () => {
  it("R10: both Void meters, in Indigo, with their ranges", async () => {
    expect(await meterId("Void Alignment")).toMatchObject({
      scope: "party",
      color: "indigo",
      min_value: 0,
      max_value: 10,
    });
    expect(await meterId("Will of the Void")).toMatchObject({
      scope: "character",
      color: "indigo",
      min_value: 0,
      max_value: 5,
    });
  });

  it("R10: current values and notes are carried over", async () => {
    const will = await meterId("Will of the Void");
    const align = await meterId("Void Alignment");
    const { data: w } = await service
      .from("meter_values")
      .select("value, notes")
      .eq("meter_id", will?.id ?? "")
      .eq("character_id", fx.characterId)
      .single();
    expect(w).toEqual({ value: 3, notes: "Heard the static" });
    const { data: a } = await service
      .from("meter_values")
      .select("value")
      .eq("meter_id", align?.id ?? "")
      .is("character_id", null)
      .single();
    expect(a?.value).toBe(6);
  });

  it("R10: the ten powers, used with DM approval, with their costs", async () => {
    const { data } = await service
      .from("campaign_abilities")
      .select("name, cost_amount, who")
      .eq("campaign_id", fx.campaignId)
      .order("position");
    expect(data).toHaveLength(10);
    expect(data?.every((a) => a.who === "approval")).toBe(true);
    expect(data?.find((a) => a.name === "Director's Cut")?.cost_amount).toBe(3);
    expect(data?.find((a) => a.name === "Jump-Cut")?.cost_amount).toBe(2);
  });

  it("R10: a power's use adds its cost to the user's Will", async () => {
    const { data: jump } = await service
      .from("campaign_abilities")
      .select("id")
      .eq("campaign_id", fx.campaignId)
      .eq("name", "Skill Montage")
      .single();
    await dm.rpc("use_ability", {
      p_ability_id: jump?.id ?? "",
      p_character_id: fx.characterId,
    });
    const will = await meterId("Will of the Void");
    const { data } = await service
      .from("meter_values")
      .select("value")
      .eq("meter_id", will?.id ?? "")
      .eq("character_id", fx.characterId)
      .single();
    expect(data?.value).toBe(4);
  });

  it("R10: That's a Wrap adds 3 to every character's Will, the user's included once", async () => {
    const { data: wrap } = await service
      .from("campaign_abilities")
      .select("id")
      .eq("campaign_id", fx.campaignId)
      .eq("name", "That's a Wrap")
      .single();
    const will = await meterId("Will of the Void");
    await dm.rpc("set_meter_value", {
      p_meter_id: will?.id ?? "",
      p_character_id: fx.characterId,
      p_value: 0,
    });
    await dm.rpc("use_ability", {
      p_ability_id: wrap?.id ?? "",
      p_character_id: fx.characterId,
    });
    const { data } = await service
      .from("meter_values")
      .select("value")
      .eq("meter_id", will?.id ?? "")
      .eq("character_id", fx.characterId)
      .single();
    expect(data?.value).toBe(3);
  });

  it("R10, decision 0035: Will reaching 5 raises Alignment and tells the DM", async () => {
    const will = await meterId("Will of the Void");
    await dm.rpc("set_meter_value", {
      p_meter_id: will?.id ?? "",
      p_character_id: fx.characterId,
      p_value: 5,
    });
    const align = await meterId("Void Alignment");
    const { data } = await service
      .from("meter_values")
      .select("value")
      .eq("meter_id", align?.id ?? "")
      .is("character_id", null)
      .single();
    expect(data?.value).toBe(7);
    const notes = await dm
      .from("mechanic_notices")
      .select("message")
      .eq("campaign_id", fx.campaignId);
    expect(
      notes.data?.some((n) => n.message.includes("loses control for 1 turn")),
    ).toBe(true);
  });

  it("R10: running it twice changes nothing", async () => {
    await service.rpc("setup_void_mechanics", { p_campaign_id: fx.campaignId });
    const { count } = await service
      .from("campaign_meters")
      .select("id", { count: "exact", head: true })
      .eq("campaign_id", fx.campaignId);
    expect(count).toBe(2);
  });

  it("R10: only the service role can run it", async () => {
    const r = await player.rpc("setup_void_mechanics", {
      p_campaign_id: fx.campaignId,
    });
    expect(r.error).not.toBeNull();
  });
});
