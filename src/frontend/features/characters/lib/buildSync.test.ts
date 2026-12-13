import { describe, expect, it } from "vitest";
import { buildCharacter, indexContent } from "@/lib/ruleset/engine";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { ruleset, select } from "@/lib/ruleset/engine.test-helpers";
import { EMPTY_HOLDINGS, planSync } from "./buildSync";
import { planLevelSync } from "./levelSync";
import { describeSync, isEmptySync } from "./describeSync";

/** What a build adds to a character's existing rows (decisions 0006, 0009). */

const elfRogue = buildCharacter(ruleset, select(), {
  "species:elf/keen-senses": ["insight"],
  "species:elf/lineage": ["high-elf"],
});

describe("planSync", () => {
  it("R1: a new character gets every fixed grant and pick", () => {
    const plan = planSync(elfRogue, ruleset, EMPTY_HOLDINGS);
    expect(plan.newSkills.map((s) => s.skill)).toEqual(
      expect.arrayContaining(["stealth", "acrobatics", "insight"]),
    );
    expect(plan.lists.saving_throw_proficiencies).toEqual([
      "dexterity",
      "intelligence",
    ]);
    expect(plan.lists.tool_proficiencies).toEqual(["Thieves' Tools"]);
    expect(plan.lists.weapon_proficiencies).toContain("Simple Weapons");
    expect(plan.spells.map((s) => s.name)).toContain("Light");
    expect(plan.features.map((f) => f.name)).toContain("Alert");
    expect(plan.stats.darkvision).toBe(60);
  });

  it("R6: only what's missing is added, and nothing the player has is removed", () => {
    const plan = planSync(elfRogue, ruleset, {
      ...EMPTY_HOLDINGS,
      skills: [{ skill: "Stealth", is_expertise: false }],
      tools: ["thieves' tools", "Dice"],
      saves: ["dexterity"],
      darkvision: 120,
    });
    expect(plan.newSkills.map((s) => s.skill)).not.toContain("stealth");
    expect(plan.lists.tool_proficiencies).toBeUndefined();
    expect(plan.lists.saving_throw_proficiencies).toEqual([
      "dexterity",
      "intelligence",
    ]);
    expect(plan.stats.darkvision).toBeUndefined();
  });

  it("R6: Expertise gained on a skill the character has upgrades that row", () => {
    const b = buildCharacter(ruleset, select(), {
      "class:rogue/expertise": ["stealth", "acrobatics"],
    });
    const plan = planSync(b, ruleset, {
      ...EMPTY_HOLDINGS,
      skills: [{ skill: "stealth", is_expertise: false }],
    });
    expect(plan.newExpertise).toEqual(["stealth"]);
    expect(plan.newSkills.find((s) => s.skill === "acrobatics")?.expertise).toBe(true);
  });

  it("R6: a fully applied build has nothing left to add", () => {
    const applied = planSync(elfRogue, ruleset, EMPTY_HOLDINGS);
    const holdings = {
      ...EMPTY_HOLDINGS,
      skills: applied.newSkills.map((s) => ({
        skill: s.skill,
        is_expertise: s.expertise,
      })),
      saves: applied.lists.saving_throw_proficiencies ?? [],
      tools: applied.lists.tool_proficiencies ?? [],
      armor: applied.lists.armor_proficiencies ?? [],
      weapons: applied.lists.weapon_proficiencies ?? [],
      languages: applied.lists.languages_known ?? [],
      resistances: applied.lists.damage_resistances ?? [],
      features: applied.features.map((f) => f.name),
      spells: applied.spells.map((s) => s.name),
      resources: applied.resources,
      darkvision: 60,
      speed: elfRogue.speed,
      size: elfRogue.size,
    };
    const again = planSync(elfRogue, ruleset, holdings);
    expect(isEmptySync(again)).toBe(true);
    expect(describeSync(again)).toEqual([]);
  });

  it("R3: a resource that grows with level is raised, current included", () => {
    const rager = {
      ...elfRogue,
      resources: [
        { name: "Rage", max: 3, source: "Class: Barbarian" },
        { name: "Second Wind", max: 2, source: "Class: Fighter" },
      ],
    };
    const plan = planSync(rager, ruleset, {
      ...EMPTY_HOLDINGS,
      resources: [
        { name: "rage", max: 2 },
        { name: "Second Wind", max: 4 },
      ],
    });
    expect(plan.raisedResources).toEqual([{ name: "rage", max: 3, gain: 1 }]);
    expect(plan.resources).toEqual([]);
    expect(describeSync(plan)).toContain("Rage: 2 → 3 uses");
  });

  it("R3: a level-up adds only what the level brings, not older gaps", () => {
    const level1 = buildCharacter(ruleset, select(), {});
    const withExpertise = buildCharacter(ruleset, select(), {
      "class:rogue/expertise": ["stealth", "acrobatics"],
    });
    // Nothing from the build is on the sheet yet (a character made before builds).
    const plan = planLevelSync(level1, withExpertise, ruleset, EMPTY_HOLDINGS);
    expect(plan.lists.saving_throw_proficiencies).toBeUndefined();
    expect(plan.features).toEqual([]);
    expect(plan.newExpertise).toEqual(["stealth", "acrobatics"]);
    expect(plan.newSkills).toEqual([]);
  });
});

describe("planSync features", () => {
  const full = indexContent(loadRulesetFromDisk("dnd-2024").content);

  it("R4: a feat's own feature joins the feat's row instead of repeating it (Magic Initiate)", () => {
    const sage = buildCharacter(
      full,
      {
        species: "human",
        background: "sage",
        class: "wizard",
        subclass: null,
        level: 1,
        backgroundAbilities: { intelligence: 2, constitution: 1 },
      },
      {},
    );
    const rows = planSync(sage, full, EMPTY_HOLDINGS).features.filter((f) =>
      f.name.startsWith("Magic Initiate"),
    );
    expect(rows.map((f) => f.name)).toEqual(["Magic Initiate (Wizard)"]);
    expect(rows[0].description).toMatch(/Two Wizard cantrips/);
    expect(rows[0].description).toMatch(/once per Long Rest without a slot/);
  });
});
