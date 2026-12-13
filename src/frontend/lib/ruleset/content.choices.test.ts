import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "./disk";
import { spellCastingAbility } from "./effects";
import { buildCharacter, indexContent, type Decisions } from "./engine";
import type { Grant } from "./schema";

/**
 * Every pick tells the player what it does (plan feature-choices, R12).
 * Starting-equipment bundles are left out: their options list the items.
 */
const { content } = loadRulesetFromDisk("dnd-2024");

type ChoiceGrant = Extract<Grant, { type: "choice" }>;

function* choicesIn(
  grants: readonly Grant[] | undefined,
  where: string,
): Generator<[string, ChoiceGrant]> {
  for (const g of grants ?? []) {
    if (g.type !== "choice") continue;
    yield [where, g];
    for (const o of g.options ?? []) yield* choicesIn(o.grants, `${where} > ${o.name}`);
  }
}

function* everyChoice(): Generator<[string, ChoiceGrant]> {
  for (const item of content) {
    if (!("grants" in item)) continue;
    yield* choicesIn(item.grants, `${item.kind}:${item.key}`);
  }
}

describe("choice options explain themselves", () => {
  it("R12: every named option has a summary", () => {
    const missing = new Set<string>();
    for (const [where, choice] of everyChoice()) {
      if (choice.id === "equipment") continue;
      for (const o of choice.options ?? []) {
        if (!o.summary?.trim()) missing.add(`${where} / ${choice.label} / ${o.name}`);
      }
    }
    expect([...missing]).toEqual([]);
  });

  it("R12: every feat has a summary", () => {
    const missing = content
      .filter((c) => c.kind === "feat")
      .filter((f) => !f.summary.trim())
      .map((f) => f.key);
    expect(missing).toEqual([]);
  });
});

describe("option effects on real characters", () => {
  const ruleset = indexContent(content);
  const fighter = (level: number, decisions: Decisions, species = "human") =>
    buildCharacter(
      ruleset,
      {
        species,
        background: "soldier",
        class: "fighter",
        subclass: null,
        level,
        backgroundAbilities: { strength: 2, constitution: 1 },
      },
      decisions,
    );

  it("R13: a Drow's lineage spells use the ability picked for them", () => {
    const built = fighter(
      3,
      {
        "species:elf/lineage": ["drow"],
        "species:elf/spellcasting-ability": ["charisma"],
      },
      "elf",
    );
    expect(spellCastingAbility(built, "faerie-fire")).toBe("charisma");
  });

  it("R13: the Dueling fighting style adds +2 damage to one-handed melee weapons", () => {
    const built = fighter(1, { "class:fighter/fighting-style": ["dueling"] });
    expect(built.effects).toContainEqual(
      expect.objectContaining({
        kind: "damage",
        amount: 2,
        weapons: ["one-handed-melee"],
      }),
    );
  });

  it("R13: a Goliath's ancestry has uses equal to the Proficiency Bonus", () => {
    const built = fighter(
      5,
      { "species:goliath/giant-ancestry": ["stones-endurance"] },
      "goliath",
    );
    expect(built.resources).toContainEqual(
      expect.objectContaining({ name: "Stone's Endurance (Stone Giant)", max: 3 }),
    );
  });

  it("R13: a Human picks Small or Medium", () => {
    const built = fighter(1, { "species:human/size": ["small"] });
    expect(built.size).toBe("Small");
  });
});
