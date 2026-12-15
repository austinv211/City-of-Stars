import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { service, signedIn, USERS, type Client } from "./clients";
import type { TablesUpdate } from "@/types/database";
import { setupRlsFixture, teardownRlsFixture, type RlsFixture } from "./fixture";

/**
 * Wild Shape's form state (plan wild-forms-addon R1b, R1f; decisions 0053,
 * 0054). The form lives in `transformation`; `wild_shape` stays in step for
 * older apps; Incapacitated, a condition that includes it, or 0 HP ends a
 * Wild Shape form, whichever screen made the change.
 */

let fx: RlsFixture;
let player: Client;

const wolf = {
  kind: "wild_shape",
  form: "wolf",
  started_at: "2026-12-15T20:00:00Z",
  by: USERS.player1.id,
};

async function row() {
  const { data, error } = await service
    .from("characters")
    .select("wild_shape, transformation")
    .eq("id", fx.characterId)
    .single();
  if (error) throw error;
  return data;
}

async function update(values: TablesUpdate<"characters">) {
  const { error } = await player
    .from("characters")
    .update(values)
    .eq("id", fx.characterId);
  if (error) throw error;
}

beforeAll(async () => {
  fx = await setupRlsFixture();
  player = await signedIn(USERS.player1);
});

afterAll(teardownRlsFixture);

beforeEach(async () => {
  await service
    .from("characters")
    .update({ transformation: null, wild_shape: null, conditions: [], hp_current: 10 })
    .eq("id", fx.characterId);
});

describe("keeping wild_shape in step (R1f)", () => {
  it("R1f: a transformation sets wild_shape, and clearing it clears both", async () => {
    await update({ transformation: wolf });
    expect(await row()).toMatchObject({ wild_shape: "wolf", transformation: wolf });
    await update({ transformation: null });
    expect(await row()).toEqual({ wild_shape: null, transformation: null });
  });

  it("R1f: an older app writing wild_shape gets a transformation", async () => {
    await update({ wild_shape: "rat" });
    const after = await row();
    expect(after.wild_shape).toBe("rat");
    expect(after.transformation).toMatchObject({
      kind: "wild_shape",
      form: "rat",
      by: USERS.player1.id,
    });
    await update({ wild_shape: null });
    expect((await row()).transformation).toBeNull();
  });

  it("R1f: a disguise isn't a Wild Shape form, so wild_shape stays empty", async () => {
    await update({
      transformation: {
        kind: "disguise",
        form: { name: "A guard" },
        started_at: wolf.started_at,
        by: wolf.by,
      },
    });
    expect((await row()).wild_shape).toBeNull();
  });

  it("R1f: an unknown kind is refused", async () => {
    const { error } = await player
      .from("characters")
      .update({ transformation: { kind: "dragon", form: "x" } })
      .eq("id", fx.characterId);
    expect(error?.code).toBe("23514");
  });
});

describe("what ends a form (R1b)", () => {
  it("R1b: Incapacitated, or a condition that includes it, ends Wild Shape", async () => {
    for (const condition of [
      "Incapacitated",
      "Paralyzed",
      "Petrified",
      "Stunned",
      "Unconscious",
    ]) {
      await update({ transformation: wolf });
      await update({ conditions: ["Prone", condition] });
      expect(await row()).toEqual({ wild_shape: null, transformation: null });
      await update({ conditions: [] });
    }
  });

  it("R1b: other conditions leave the form alone", async () => {
    await update({ transformation: wolf });
    await update({ conditions: ["Poisoned", "Prone"] });
    expect((await row()).wild_shape).toBe("wolf");
  });

  it("R1b: dropping to 0 HP ends Wild Shape", async () => {
    await update({ transformation: wolf });
    await update({ hp_current: 0 });
    expect((await row()).transformation).toBeNull();
  });

  it("R1b: a downed Druid can't start a form", async () => {
    await update({ hp_current: 0 });
    await update({ transformation: wolf });
    expect((await row()).transformation).toBeNull();
  });
});
