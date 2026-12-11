import { describe, expect, it } from "vitest";
import { buildCharacter, indexContent, type Selection } from "./engine";
import { content } from "./engine.fixtures";
const ruleset = indexContent(content);

function select(overrides: Partial<Selection> = {}): Selection {
  return {
    species: "elf",
    background: "criminal",
    class: "rogue",
    subclass: null,
    level: 1,
    backgroundAbilities: { dexterity: 2, intelligence: 1 },
    ...overrides,
  };
}

const pendingIds = (b: ReturnType<typeof buildCharacter>) =>
  b.pending.map((p) => p.path).sort();

describe("buildCharacter grants", () => {
  it("R1: applies fixed grants from species, background and class, with their sources", () => {
    const b = buildCharacter(ruleset, select(), {});
    expect(b.senses.darkvision).toBe(60);
    expect(b.skills.stealth?.sources).toEqual(["Background: Criminal"]);
    expect(Object.keys(b.tools)).toEqual(["thieves-tools"]);
    expect(Object.keys(b.saves).sort()).toEqual(["dexterity", "intelligence"]);
    expect(b.feats.map((f) => f.key)).toEqual(["alert"]);
    expect(b.speed).toBe(30);
  });

  it("R1: background ability bonuses must be +2/+1 or +1/+1/+1 within its three options", () => {
    expect(buildCharacter(ruleset, select(), {}).abilityBonuses).toMatchObject({
      dexterity: 2,
      intelligence: 1,
    });
    expect(
      buildCharacter(
        ruleset,
        select({
          backgroundAbilities: { dexterity: 1, constitution: 1, intelligence: 1 },
        }),
        {},
      ).errors,
    ).toEqual([]);
    expect(
      buildCharacter(
        ruleset,
        select({ backgroundAbilities: { strength: 2, dexterity: 1 } }),
        {},
      ).errors,
    ).toHaveLength(1);
    expect(
      buildCharacter(ruleset, select({ backgroundAbilities: { dexterity: 3 } }), {})
        .errors,
    ).toHaveLength(1);
  });
});

describe("buildCharacter choices", () => {
  it("R2: a choice stays pending until decided, and its pick becomes a real proficiency", () => {
    const before = buildCharacter(ruleset, select(), {});
    expect(pendingIds(before)).toContain("species:elf/keen-senses");
    const after = buildCharacter(ruleset, select(), {
      "species:elf/keen-senses": ["perception"],
    });
    expect(pendingIds(after)).not.toContain("species:elf/keen-senses");
    expect(after.skills.perception?.sources).toEqual(["Species: Elf (Keen Senses)"]);
  });

  it("R2: a pick outside the legal options is rejected and the choice stays pending", () => {
    const b = buildCharacter(ruleset, select(), {
      "species:elf/keen-senses": ["arcana"],
    });
    expect(b.errors).toHaveLength(1);
    expect(pendingIds(b)).toContain("species:elf/keen-senses");
    expect(b.skills.arcana).toBeUndefined();
  });

  it("R2: expertise only offers skills the character is proficient in, and marks them expert", () => {
    const b = buildCharacter(ruleset, select(), {});
    const expertise = b.pending.find((p) => p.path === "class:rogue/expertise");
    expect(expertise?.options.map((o) => o.value).sort()).toEqual([
      "acrobatics",
      "stealth",
    ]);

    const decided = buildCharacter(ruleset, select(), {
      "class:rogue/skills": ["perception", "insight"],
      "class:rogue/expertise": ["stealth", "perception"],
    });
    expect(decided.skills.stealth?.expertise).toBe(true);
    expect(decided.skills.perception?.expertise).toBe(true);
    expect(decided.skills.insight?.expertise).toBe(false);
  });

  it("R2: an option choice applies the option's own grants, each at its level (Elven Lineage)", () => {
    const decisions = { "species:elf/lineage": ["high-elf"] };
    expect(
      buildCharacter(ruleset, select(), decisions).spells.map((s) => s.key),
    ).toEqual(["light"]);
    expect(
      buildCharacter(ruleset, select({ level: 3 }), decisions)
        .spells.map((s) => s.key)
        .sort(),
    ).toEqual(["light", "misty-step"]);
  });

  it("R2: a chosen feat brings its own choices (Human Versatile → Skilled)", () => {
    const human = select({ species: "human" });
    const b = buildCharacter(ruleset, human, {
      "species:human/versatile": ["skilled"],
    });
    expect(b.feats.map((f) => f.key).sort()).toEqual(["alert", "skilled"]);
    const skilled = b.pending.find(
      (p) => p.path === "species:human/versatile:skilled/picks",
    );
    expect(skilled?.remaining).toBe(3);
  });

  it("R2: a non-repeatable feat the character already has isn't offered again", () => {
    const b = buildCharacter(ruleset, select({ species: "human" }), {});
    const versatile = b.pending.find((p) => p.path === "species:human/versatile");
    expect(versatile?.options.map((o) => o.value)).toEqual(["skilled"]);
  });

  it("R2: weapon mastery offers weapons of the category and records the mastery property", () => {
    const b = buildCharacter(ruleset, select(), {
      "class:rogue/mastery": ["dagger", "shortbow"],
    });
    expect(b.weaponMasteries).toEqual({ dagger: "Nick", shortbow: "Vex" });
    const bad = buildCharacter(ruleset, select(), {
      "class:rogue/mastery": ["rapier"],
    });
    expect(bad.errors).toHaveLength(1);
  });

  it("R3: class choices arrive at their level, not before", () => {
    expect(pendingIds(buildCharacter(ruleset, select({ level: 3 }), {}))).not.toContain(
      "class:rogue/asi-4",
    );
    expect(pendingIds(buildCharacter(ruleset, select({ level: 4 }), {}))).toContain(
      "class:rogue/asi-4",
    );
  });

  it("R2: an ability choice may pick the same ability twice for +2", () => {
    const b = buildCharacter(ruleset, select({ level: 4 }), {
      "class:rogue/asi-4": ["ability-score-improvement"],
      "class:rogue/asi-4:ability-score-improvement/increase": [
        "dexterity",
        "dexterity",
      ],
    });
    expect(b.abilityBonuses.dexterity).toBe(4);
  });

  it("R1: one skill from two sources is one proficiency with both sources", () => {
    const b = buildCharacter(ruleset, select(), {
      "class:rogue/skills": ["stealth", "insight"],
    });
    expect(b.skills.stealth?.sources).toEqual([
      "Background: Criminal",
      "Class: Rogue (Skills)",
    ]);
  });
});
