import { describe, expect, it } from "vitest";
import { buildCharacter, type Decisions, indexContent, type Selection } from "./engine";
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

  it("R2: weapon mastery offers only the weapons the class allows and records the mastery property", () => {
    const b = buildCharacter(ruleset, select(), {
      "class:rogue/mastery": ["dagger", "shortbow"],
    });
    expect(b.weaponMasteries).toEqual({ dagger: "Nick", shortbow: "Vex" });
    const bad = buildCharacter(ruleset, select(), {
      "class:rogue/mastery": ["greataxe"],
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

  it("R3: picking a skill the background already gives is flagged and the pick stays open", () => {
    const b = buildCharacter(ruleset, select(), {
      "class:rogue/skills": ["stealth", "insight"],
    });
    expect(b.skills.stealth?.sources).toEqual(["Background: Criminal"]);
    expect(b.errors).toEqual(['"stealth" isn\'t a legal pick for Skills']);
    expect(b.pending.find((p) => p.path === "class:rogue/skills")?.remaining).toBe(1);
  });
});

describe("buildCharacter grouped and filtered choices", () => {
  const warlock = (level: number) => select({ class: "warlock", level });
  const optionsAt = (b: ReturnType<typeof buildCharacter>, path: string) =>
    b.pending.find((p) => p.path === path)?.options.map((o) => o.value) ?? [];

  it("R3: an option taken in one choice of a group isn't offered by the others, unless repeatable", () => {
    const b = buildCharacter(ruleset, warlock(2), {
      "class:warlock/invocations-1": ["lessons"],
      "class:warlock/invocations-2": ["armor-of-shadows"],
    });
    expect(b.errors).toEqual([]);
    const next = buildCharacter(ruleset, warlock(5), {
      "class:warlock/invocations-1": ["lessons"],
      "class:warlock/invocations-2": ["armor-of-shadows"],
    });
    expect(optionsAt(next, "class:warlock/invocations-5")).toEqual([
      "pact-of-the-blade",
      "lessons",
    ]);
  });

  it("R3: options with a level or option prerequisite appear only once it's met", () => {
    const decisions = {
      "class:warlock/invocations-1": ["pact-of-the-blade"],
      "class:warlock/invocations-2": ["armor-of-shadows"],
    };
    expect(
      optionsAt(
        buildCharacter(ruleset, warlock(5), decisions),
        "class:warlock/invocations-5",
      ),
    ).toContain("thirsting-blade");
    const noPact = {
      "class:warlock/invocations-1": ["lessons"],
      "class:warlock/invocations-2": ["armor-of-shadows"],
    };
    expect(
      optionsAt(
        buildCharacter(ruleset, warlock(5), noPact),
        "class:warlock/invocations-5",
      ),
    ).not.toContain("thirsting-blade");
  });

  it("R2: a spell choice can draw on several class lists within a level range", () => {
    const b = buildCharacter(ruleset, warlock(1), {});
    expect(optionsAt(b, "class:warlock/secrets").sort()).toEqual([
      "bless",
      "detect-magic",
    ]);
  });
});

describe("buildCharacter hit points", () => {
  it("R1: the class hit die and per-level HP bonuses are reported separately", () => {
    const human = buildCharacter(ruleset, select({ species: "human" }), {});
    expect([human.hitDie, human.hpPerLevel]).toEqual([8, 1]);
    const elf = buildCharacter(ruleset, select(), {});
    expect([elf.hitDie, elf.hpPerLevel]).toEqual([8, 0]);
  });
});

describe("buildCharacter feat prerequisites", () => {
  const featOptions = (selection: Selection) =>
    buildCharacter(ruleset, selection, {})
      .pending.find((p) => p.path === "class:rogue/asi-4")
      ?.options.map((o) => o.value) ?? [];
  const scores = (str: number, dex: number) => ({
    strength: str,
    dexterity: dex,
    constitution: 10,
    intelligence: 10,
    wisdom: 10,
    charisma: 10,
  });

  it("R3: a feat needing Str or Dex 13 is offered only once one reaches 13, background bonus included", () => {
    expect(featOptions(select({ level: 4, baseScores: scores(10, 10) }))).not.toContain(
      "grappler",
    );
    expect(featOptions(select({ level: 4, baseScores: scores(10, 11) }))).toContain(
      "grappler",
    );
  });

  it("R3: feats needing a feature or armor training wait until the character has it", () => {
    const options = featOptions(select({ level: 4, baseScores: scores(10, 10) }));
    expect(options).not.toContain("war-caster");
    expect(options).not.toContain("heavy-armor-master");
  });
});

describe("buildCharacter avoids wasted picks", () => {
  const at4 = (decisions: Decisions) =>
    buildCharacter(ruleset, select({ level: 4 }), decisions);
  const optionsAt = (b: ReturnType<typeof buildCharacter>, path: string) =>
    b.pending.find((p) => p.path === path)?.options.map((o) => o.value) ?? [];

  it("R3: skill pickers leave out skills the character already has from elsewhere", () => {
    expect(
      optionsAt(buildCharacter(ruleset, select(), {}), "class:rogue/skills"),
    ).toEqual(["perception", "insight"]);
  });

  it("R3: proficiency-or-expertise gives Expertise when the skill is already proficient", () => {
    const b = at4({
      "class:rogue/asi-4": ["keen-mind"],
      "class:rogue/asi-4:keen-mind/lore": ["stealth"],
    });
    expect(b.errors).toEqual([]);
    expect(b.skills.stealth?.expertise).toBe(true);
    const fresh = at4({
      "class:rogue/asi-4": ["keen-mind"],
      "class:rogue/asi-4:keen-mind/lore": ["perception"],
    });
    expect(fresh.skills.perception?.expertise).toBe(false);
  });

  it("R3: an option needing a missing save is hidden once that save is proficient", () => {
    const b = at4({ "class:rogue/asi-4": ["resilient"] });
    expect(optionsAt(b, "class:rogue/asi-4:resilient/ability")).toEqual(["strength"]);
  });
});

describe("buildCharacter speed and hit points", () => {
  it("R1: speed bonuses add to walking speed; other movement modes are kept apart", () => {
    const b = buildCharacter(ruleset, select({ level: 4 }), {
      "class:rogue/asi-4": ["speedy"],
    });
    expect(b.speed).toBe(40);
    expect(b.speeds).toEqual({ climb: 30 });
    expect(b.hpBonus).toBe(40);
  });
});

describe("buildCharacter ruleset-wide rules", () => {
  it("R1: every character knows Common and picks two other standard languages", () => {
    const b = buildCharacter(ruleset, select(), {});
    expect(b.languages).toHaveProperty("common.sources", ["Languages"]);
    const pick = b.pending.find((p) => p.path === "rules:languages/standard");
    expect(pick?.remaining).toBe(2);
    expect(pick?.options.map((o) => o.value)).toEqual(["elvish", "draconic"]);
  });
});

describe("buildCharacter conflicting picks", () => {
  it("R3: when two choices pick the same skill, the earlier one keeps it and the later one reopens", () => {
    const b = buildCharacter(ruleset, select({ species: "human" }), {
      "species:human/skillful": ["perception"],
      "class:rogue/skills": ["perception", "insight"],
    });
    expect(b.skills.perception?.sources).toEqual(["Species: Human (Skillful)"]);
    expect(b.errors).toEqual(['"perception" isn\'t a legal pick for Skills']);
    expect(b.pending.find((p) => p.path === "class:rogue/skills")?.remaining).toBe(1);
  });
});

describe("buildCharacter conflicting option picks", () => {
  it("R3: two invocation slots picking the same invocation keep the first and reopen the second", () => {
    const b = buildCharacter(ruleset, select({ class: "warlock", level: 2 }), {
      "class:warlock/invocations-1": ["armor-of-shadows"],
      "class:warlock/invocations-2": ["armor-of-shadows"],
    });
    expect(b.optionPicks.map((p) => p.path)).toEqual(["class:warlock/invocations-1"]);
    expect(b.errors).toEqual([
      '"armor-of-shadows" isn\'t a legal pick for Eldritch Invocation',
    ]);
  });
});

describe("buildCharacter conflicting feat picks", () => {
  it("R3: a non-repeatable feat picked at two ASI levels stays with the earlier level", () => {
    const b = buildCharacter(ruleset, select({ level: 8 }), {
      "class:rogue/asi-4": ["keen-mind"],
      "class:rogue/asi-8": ["keen-mind"],
    });
    expect(b.feats.filter((f) => f.key === "keen-mind").map((f) => f.via)).toEqual([
      "class:rogue/asi-4",
    ]);
    expect(b.errors).toEqual(['"keen-mind" isn\'t a legal pick for Feat']);
  });
});

describe("buildCharacter offered options", () => {
  it("R3: an earlier choice doesn't offer what a later choice already picked", () => {
    const b = buildCharacter(ruleset, select({ species: "human" }), {
      "class:rogue/skills": ["perception", "insight"],
    });
    const skillful = b.pending.find((p) => p.path === "species:human/skillful");
    expect(skillful?.options.map((o) => o.value)).not.toContain("perception");
    expect(skillful?.options.map((o) => o.value)).not.toContain("stealth");
  });
});
