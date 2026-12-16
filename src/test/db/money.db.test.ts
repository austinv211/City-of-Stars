import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CURRENCY_PRESETS, DND_COINS } from "@/core/lib/currency";
import type { Json } from "@/types/database";
import { service, signedIn, USERS, type Client } from "./clients";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/** A stored JSON value: the column is non-null. */
type JsonValue = NonNullable<Json>;

/**
 * Campaign currency and character money (decisions 0028, 0040, 0041).
 *
 * Money only changes through set_money (owner or DM, compare-and-set) and
 * change_campaign_currency (the campaign's creator, every wallet in one
 * transaction). A campaign made by any insert path has a currency.
 */

let fx: RlsFixture;
let dm: Client;
let player: Client;
let outsider: Client;

const DOLLARS = CURRENCY_PRESETS.dollars as unknown as JsonValue;

beforeAll(async () => {
  fx = await setupRlsFixture();
  [dm, player, outsider] = await Promise.all([
    signedIn(USERS.dm),
    signedIn(USERS.player1),
    signedIn(USERS.player2),
  ]);
});

afterAll(teardownRlsFixture);

beforeEach(async () => {
  await service
    .from("campaigns")
    .update({ currency: DND_COINS as unknown as JsonValue })
    .eq("id", fx.campaignId);
  await service.from("characters").update({ money: {} }).eq("id", fx.characterId);
  await service.from("character_inventory").delete().eq("character_id", fx.characterId);
});

async function money(): Promise<Record<string, number>> {
  const { data } = await service
    .from("characters")
    .select("money")
    .eq("id", fx.characterId)
    .single();
  return (data?.money ?? {}) as Record<string, number>;
}

async function currency(): Promise<Record<string, unknown>> {
  const { data } = await service
    .from("campaigns")
    .select("currency")
    .eq("id", fx.campaignId)
    .single();
  return data?.currency as Record<string, unknown>;
}

const setMoney = (who: Client, expected: Json, next: Json) =>
  who.rpc("set_money", {
    p_character_id: fx.characterId,
    p_expected: expected,
    p_next: next,
  });

describe("defaults", () => {
  it("R12: a campaign inserted without a currency gets D&D coins", async () => {
    const { data } = await service
      .from("campaigns")
      .insert({ name: "No Currency Given", created_by: USERS.dm.id })
      .select("id, currency")
      .single();
    expect(data?.currency).toEqual(DND_COINS);
    await service.from("campaigns").delete().eq("id", data!.id);
  });

  it("R12: a new character starts with an empty wallet", async () => {
    const { data } = await service
      .from("characters")
      .insert({
        campaign_id: fx.campaignId,
        owner_id: USERS.player1.id,
        name: "Fresh Wallet",
        class: "Rogue",
        species: "Elf",
        background: "Criminal",
        level: 1,
        status: "draft",
        hp_max: 8,
        hp_current: 8,
        ac: 12,
      })
      .select("id, money")
      .single();
    expect(data?.money).toEqual({});
    await service.from("characters").delete().eq("id", data!.id);
  });

  it("R12: a currency the app can't use is refused", async () => {
    const { error } = await service
      .from("campaigns")
      .update({ currency: { ...DND_COINS, gpValue: 0 } as unknown as JsonValue })
      .eq("id", fx.campaignId);
    expect(error?.code).toBe("23514"); // check_violation
  });
});

describe("set_money", () => {
  it("R14: the owner changes their money when it's still what they saw", async () => {
    const { error } = await setMoney(player, {}, { gp: 15 });
    expect(error).toBeNull();
    expect(await money()).toEqual({ gp: 15 });
  });

  it("R14: the campaign's DM can change a player's money", async () => {
    const { error } = await setMoney(dm, {}, { sp: 3 });
    expect(error).toBeNull();
    expect(await money()).toEqual({ sp: 3 });
  });

  it("R14: a change based on old money is refused, so nothing is lost", async () => {
    await setMoney(player, {}, { gp: 10 });
    const { error } = await setMoney(dm, {}, { gp: 1 });
    expect(error?.code).toBe("40001"); // serialization_failure: reload and retry
    expect(await money()).toEqual({ gp: 10 });
  });

  it("R14: someone outside the campaign is refused", async () => {
    const { error } = await setMoney(outsider, {}, { gp: 999 });
    expect(error?.code).toBe("42501");
    expect(await money()).toEqual({});
  });

  it("R14: negative counts and coins the currency lacks are refused", async () => {
    expect((await setMoney(player, {}, { gp: -1 })).error?.code).toBe("22023");
    expect((await setMoney(player, {}, { cent: 5 })).error?.code).toBe("22023");
    expect((await setMoney(player, {}, { gp: 1.5 })).error?.code).toBe("22023");
  });

  it("R14: money can't be written around set_money", async () => {
    const { error } = await player
      .from("characters")
      .update({ money: { gp: 5000 } })
      .eq("id", fx.characterId);
    expect(error?.code).toBe("42501");
    expect(await money()).toEqual({});
  });

  it("R14: the owner's other edits to the character still work", async () => {
    const { error } = await player
      .from("characters")
      .update({ hp_current: 20 })
      .eq("id", fx.characterId);
    expect(error).toBeNull();
  });
});

describe("change_campaign_currency", () => {
  it("R19: converts every wallet in the campaign and saves the currency", async () => {
    await setMoney(player, {}, { gp: 142, cp: 7 });
    const { error } = await dm.rpc("change_campaign_currency", {
      p_campaign_id: fx.campaignId,
      p_currency: DOLLARS,
    });
    expect(error).toBeNull();
    expect(await money()).toEqual({ cent: 1_420_700 });
    expect(await currency()).toEqual(CURRENCY_PRESETS.dollars);
  });

  it("R19: converting back rounds down to whole coins, largest first, never EP", async () => {
    await service
      .from("campaigns")
      .update({ currency: DOLLARS })
      .eq("id", fx.campaignId);
    await service
      .from("characters")
      .update({ money: { cent: 1_420_099 } })
      .eq("id", fx.characterId);
    await dm.rpc("change_campaign_currency", {
      p_campaign_id: fx.campaignId,
      p_currency: DND_COINS as unknown as JsonValue,
    });
    expect(await money()).toEqual({ pp: 14, gp: 2 });
  });

  it("R19: a player can't change the campaign's currency", async () => {
    await setMoney(player, {}, { gp: 1 });
    const { error } = await player.rpc("change_campaign_currency", {
      p_campaign_id: fx.campaignId,
      p_currency: DOLLARS,
    });
    expect(error?.code).toBe("42501");
    expect(await currency()).toEqual(DND_COINS);
    expect(await money()).toEqual({ gp: 1 });
  });
});

describe("moving existing money (R16)", () => {
  const goldItem = (quantity: number) =>
    service.from("character_inventory").insert({
      character_id: fx.characterId,
      item_name: "Gold Pieces",
      quantity,
    });

  const backfill = (cur: Json) =>
    service.rpc("backfill_campaign_money", {
      p_campaign_id: fx.campaignId,
      p_currency: cur,
    });

  it("R16: City of Stars: dollars and Gold Pieces items become one dollar balance", async () => {
    await service
      .from("characters")
      .update({ currency_dollars: 100 })
      .eq("id", fx.characterId);
    await goldItem(142);
    const { error } = await backfill(DOLLARS);
    expect(error).toBeNull();
    // $100 + 142 GP at $100 each = $14,300.
    expect(await money()).toEqual({ cent: 1_430_000 });
    const { data: items } = await service
      .from("character_inventory")
      .select("item_name")
      .eq("character_id", fx.characterId);
    expect(items).toEqual([]);
    expect(await currency()).toEqual(CURRENCY_PRESETS.dollars);
  });

  it("R16: other campaigns: Gold Pieces items move into the GP count", async () => {
    await service
      .from("characters")
      .update({ currency_dollars: 0 })
      .eq("id", fx.characterId);
    await goldItem(30);
    await backfill(DND_COINS as unknown as Json);
    expect(await money()).toEqual({ gp: 30 });
  });

  it("R16: only the service role can run the backfill", async () => {
    const { error } = await dm.rpc("backfill_campaign_money", {
      p_campaign_id: fx.campaignId,
      p_currency: DOLLARS,
    });
    expect(error).not.toBeNull();
  });
});
