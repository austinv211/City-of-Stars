import { describe, expect, it } from "vitest";
import { buildCharacter, type Decisions } from "./engine";
import { optionsAt, ruleset, select } from "./engine.test-helpers";

/** Which picks are offered, legal, and how clashing picks resolve (R3). */

describe("buildCharacter avoids wasted picks", () => {
  const at4 = (decisions: Decisions) =>
    buildCharacter(ruleset, select({ level: 4 }), decisions);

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

describe("buildCharacter reports every choice for the pickers", () => {
  it("R4: a made choice keeps its pick and offers the rest, so it can be changed", () => {
    const b = buildCharacter(ruleset, select(), {
      "class:rogue/skills": ["perception"],
    });
    const skills = b.choices.find((c) => c.path === "class:rogue/skills");
    expect(skills?.picked).toEqual(["perception"]);
    expect(skills?.options.map((o) => o.value)).toEqual(["perception", "insight"]);
  });
});
