import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { service, signedIn, USERS, type Client } from "./clients";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/**
 * Polymorph the DM casts: a Wisdom save whose failure sets the form, applied
 * by the database with the answer (plan polymorph-dm-cast; decision 0092).
 */

let fx: RlsFixture;
let dm: Client;
let player: Client;

const WOLF = { transformation: { kind: "polymorph", form: "wolf", hp: 11 } };

function ask(over: Record<string, unknown> = {}) {
  return dm.rpc("request_roll", {
    p_campaign_id: fx.campaignId,
    p_character_ids: [fx.characterId],
    p_kind: "save",
    p_ability: "wisdom",
    p_dc: 15,
    p_on_fail: WOLF,
    ...over,
  });
}

async function answer(requestId: string, natural: number) {
  const { data } = await service
    .from("roll_request_targets")
    .select("id")
    .eq("request_id", requestId)
    .single<{ id: string }>();
  const { error } = await player.rpc("answer_roll_request", {
    p_target_id: data?.id ?? "",
    p_natural: natural,
    p_modifier: 0,
    p_method: "table",
  });
  if (error) throw error;
}

async function row() {
  const { data } = await service
    .from("characters")
    .select("transformation, hp_temp, concentrating_on")
    .eq("id", fx.characterId)
    .single<{
      transformation: Record<string, unknown> | null;
      hp_temp: number;
      concentrating_on: string | null;
    }>();
  if (!data) throw new Error("no character");
  return data;
}

async function slotsUsed() {
  const { data } = await service
    .from("character_spell_slots")
    .select("slots_expended")
    .eq("character_id", fx.characterId);
  return (data ?? []).reduce(
    (n, s: { slots_expended: number }) => n + s.slots_expended,
    0,
  );
}

beforeAll(async () => {
  fx = await setupRlsFixture();
  [dm, player] = await Promise.all([signedIn(USERS.dm), signedIn(USERS.player1)]);
});

afterAll(async () => {
  await service.from("roll_requests").delete().eq("campaign_id", fx.campaignId);
  await teardownRlsFixture();
});

beforeEach(async () => {
  await service.from("roll_requests").delete().eq("campaign_id", fx.campaignId);
  await service
    .from("character_spell_slots")
    .delete()
    .eq("character_id", fx.characterId);
  await service
    .from("character_spell_slots")
    .insert({
      character_id: fx.characterId,
      spell_level: 4,
      slots_total: 1,
      slots_expended: 0,
    });
  await service
    .from("characters")
    .update({
      transformation: null,
      wild_shape: null,
      hp_temp: 0,
      concentrating_on: null,
    })
    .eq("id", fx.characterId);
});

describe("the save's failure sets the form (R2, R3)", () => {
  it("R2, R3: a failed save makes the Beast, with its HP as Temporary HP, and spends nothing", async () => {
    const { data: id, error } = await ask();
    expect(error).toBeNull();
    await answer(id ?? "", 3);
    const c = await row();
    expect(c.transformation).toMatchObject({ kind: "polymorph", form: "wolf" });
    expect(c.transformation).not.toHaveProperty("caster");
    expect(c.hp_temp).toBe(11);
    expect(c.concentrating_on).toBeNull();
    expect(await slotsUsed()).toBe(0);
  });

  it("R2: a passed save changes nothing", async () => {
    const { data: id } = await ask();
    await answer(id ?? "", 18);
    const c = await row();
    expect(c.transformation).toBeNull();
    expect(c.hp_temp).toBe(0);
  });

  it("R2: the form must be a Polymorph with a name and 1-999 HP, and needs a DC", async () => {
    const bad = (t: Record<string, unknown>) =>
      ask({ p_on_fail: { transformation: t } });
    expect((await bad({ kind: "ultimate", form: "wolf", hp: 11 })).error?.code).toBe(
      "22023",
    );
    expect((await bad({ kind: "polymorph", form: "", hp: 11 })).error?.code).toBe(
      "22023",
    );
    expect((await bad({ kind: "polymorph", form: "wolf", hp: 0 })).error?.code).toBe(
      "22023",
    );
    expect((await bad({ kind: "polymorph", form: "wolf", hp: 1000 })).error?.code).toBe(
      "22023",
    );
    expect((await ask({ p_dc: null })).error?.code).toBe("22023");
  });

  it("R2: a Beast polymorphed again takes the new Beast's HP", async () => {
    const first = await ask();
    await answer(first.data ?? "", 1);
    const again = await ask({
      p_on_fail: { transformation: { kind: "polymorph", form: "brown-bear", hp: 34 } },
    });
    await answer(again.data ?? "", 1);
    const c = await row();
    expect(c.transformation).toMatchObject({ form: "brown-bear" });
    expect(c.hp_temp).toBe(34);
  });
});

describe("how it ends (R4)", () => {
  it("R4: returning to normal takes its Temporary HP", async () => {
    const { data: id } = await ask();
    await answer(id ?? "", 1);
    await dm
      .from("characters")
      .update({ transformation: null })
      .eq("id", fx.characterId);
    const c = await row();
    expect(c.transformation).toBeNull();
    expect(c.hp_temp).toBe(0);
  });

  it("R4: losing the Temporary HP ends the form", async () => {
    const { data: id } = await ask();
    await answer(id ?? "", 1);
    await dm.from("characters").update({ hp_temp: 0 }).eq("id", fx.characterId);
    expect((await row()).transformation).toBeNull();
  });
});
