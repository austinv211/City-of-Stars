import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { buildCharacter, indexContent, type Decisions } from "@/lib/ruleset/engine";
import { EMPTY_HOLDINGS, planSync } from "./buildSync";
import { listRemovals, planChange } from "./changePlan";
import { describeChange } from "./describeChange";
import { withPlan } from "./levelSync";

/** Changing a pick on the sheet (plan feature-choices R3, R11; decision 0016). */

const ruleset = indexContent(loadRulesetFromDisk("dnd-2024").content);
const BASE: Decisions = {
  "class:fighter/fighting-style": ["defense"],
  "species:elf/lineage": ["wood-elf"],
  "class:fighter/asi-4": ["ability-score-improvement"],
  "class:fighter/asi-4:ability-score-improvement/increase": ["strength", "strength"],
};
const fighter = (decisions: Decisions, level = 4) =>
  buildCharacter(
    ruleset,
    {
      species: "elf",
      background: "soldier",
      class: "fighter",
      subclass: null,
      level,
      backgroundAbilities: { strength: 2, constitution: 1 },
    },
    decisions,
  );
const final = {
  strength: 17,
  dexterity: 14,
  constitution: 13,
  intelligence: 10,
  wisdom: 12,
  charisma: 8,
};

/** The change from BASE to `changed`, on a sheet that holds all of BASE. */
function change(changed: Decisions, level = 4) {
  const before = fighter(BASE, level);
  const holdings = withPlan(EMPTY_HOLDINGS, planSync(before, ruleset, EMPTY_HOLDINGS));
  return planChange({
    before,
    after: fighter({ ...BASE, ...changed }, level),
    ruleset,
    holdings,
    final,
    level,
  });
}

describe("planChange", () => {
  it("R11: swapping Defense for Archery removes the Defense row and adds Archery", () => {
    const plan = change({ "class:fighter/fighting-style": ["archery"] });
    expect(plan.remove.features).toEqual(["Defense"]);
    expect(plan.add.features.map((f) => f.name)).toEqual(["Archery"]);
  });

  it("R11: swapping a lineage removes its spell and lowers the speed it raised", () => {
    const plan = change({ "species:elf/lineage": ["drow"] });
    expect(plan.remove.spells).toContain("Druidcraft");
    expect(plan.remove.stats.speed).toBe(30);
    expect(plan.add.spells.map((s) => s.name)).toContain("Dancing Lights");
    expect(plan.add.stats.darkvision).toBe(120);
  });

  it("R3, R11: moving an ASI from STR to DEX moves the +2, capped at 20", () => {
    const plan = change({
      "class:fighter/asi-4:ability-score-improvement/increase": [
        "dexterity",
        "dexterity",
      ],
    });
    expect(plan.abilities).toEqual({ strength: -2, dexterity: 2 });
    expect(plan.hp).toBe(0);
  });

  it("R3: swapping the ASI for Tough raises max HP by 2 per level, and takes the +2 off", () => {
    const plan = change({ "class:fighter/asi-4": ["tough"] });
    expect(plan.abilities).toEqual({ strength: -2 });
    expect(plan.hp).toBe(8);
    expect(plan.add.features.map((f) => f.name)).toContain("Tough");
  });

  it("R3: a Constitution change moves HP for every level", () => {
    const plan = change({
      "class:fighter/asi-4:ability-score-improvement/increase": [
        "constitution",
        "strength",
      ],
    });
    expect(plan.abilities).toEqual({ strength: -1, constitution: 1 });
    expect(plan.hp).toBe(4);
  });

  it("R11: a grant another source still gives stays", () => {
    const plan = change({ "class:fighter/fighting-style": ["archery"] });
    expect(plan.remove.lists).toEqual({});
    expect(plan.remove.skills).toEqual([]);
  });

  it("R4: the preview says what the change does to scores, HP and rows", () => {
    const sheet = { final, hpMax: 36 };
    expect(
      describeChange(
        change({
          "class:fighter/asi-4:ability-score-improvement/increase": [
            "constitution",
            "strength",
          ],
        }),
        sheet,
      ),
    ).toEqual(["STR 17 → 16", "CON 13 → 14", "Max HP 36 → 40"]);
    expect(
      describeChange(change({ "class:fighter/fighting-style": ["archery"] }), sheet),
    ).toEqual(["Removes Feature: Defense", "Feature: Archery"]);
    expect(describeChange(change({ "species:elf/lineage": ["drow"] }), sheet)).toEqual(
      expect.arrayContaining(["Removes Spell: Druidcraft", "Speed: 35 → 30 ft"]),
    );
  });
});

/** Follow-ups R4 (decision 0022): a value the old pick gave can be kept. */
describe("keeping list values", () => {
  const dragonborn = (ancestry: string) =>
    buildCharacter(
      ruleset,
      {
        species: "dragonborn",
        background: "soldier",
        class: "fighter",
        subclass: null,
        level: 1,
        backgroundAbilities: { strength: 2, constitution: 1 },
      },
      { "species:dragonborn/draconic-ancestry": [ancestry] },
    );
  const before = dragonborn("black");
  const holdings = withPlan(EMPTY_HOLDINGS, planSync(before, ruleset, EMPTY_HOLDINGS));
  const plan = (keep?: Set<string>) =>
    planChange({
      before,
      after: dragonborn("blue"),
      ruleset,
      holdings,
      final,
      level: 1,
      keep,
    });

  it("R4: lists the list values a change would remove", () => {
    expect(listRemovals(plan(), holdings)).toEqual([
      { key: "damage_resistances:acid", label: "Resistance", value: "acid" },
    ]);
  });

  it("R4: a kept value stays on the sheet", () => {
    const kept = plan(new Set(["damage_resistances:acid"]));
    expect(listRemovals(kept, holdings)).toEqual([]);
    expect(kept.remove.lists.damage_resistances).toBeUndefined();
    expect(kept.add.lists.damage_resistances).toContain("lightning");
  });
});
