import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { emptyCharacter, indexContent } from "@/lib/ruleset/engine";
import { sheetEffects } from "./sheetEffects";
import { spellHooks } from "./spellEffects";

/** Per-spell numbers from effect grants (plan feature-choices, R13). */

const spells = indexContent(loadRulesetFromDisk("dnd-2024").content).all("spell");
const final = {
  strength: 10,
  dexterity: 10,
  constitution: 10,
  intelligence: 16, // +3
  wisdom: 12, // +1
  charisma: 18, // +4
};

const built = {
  ...emptyCharacter(),
  spells: [
    {
      key: "dancing-lights",
      source: "Elf",
      alwaysPrepared: true,
      via: "species:elf/lineage:drow",
    },
    {
      key: "eldritch-blast",
      source: "Warlock",
      alwaysPrepared: true,
      via: "class:warlock/cantrips-1",
    },
  ],
  effects: [
    {
      kind: "casting-ability" as const,
      ability: "intelligence" as const,
      source: "Elf",
      scope: "species:elf",
    },
    {
      kind: "spell-damage" as const,
      ability: "charisma" as const,
      spells: ["eldritch-blast"],
      source: "Agonizing Blast",
      scope: "x",
    },
    {
      kind: "spell-range" as const,
      amount: 150,
      spells: ["eldritch-blast"],
      source: "Class: Warlock (Eldritch Invocation): Eldritch Spear",
      scope: "x",
    },
  ],
};
const hooks = spellHooks({ built, effects: sheetEffects(built), spells, final });

describe("spellHooks", () => {
  it("R13: a lineage spell uses the lineage's casting ability", () => {
    expect(hooks.abilityFor("Dancing Lights")).toBe("intelligence");
    expect(hooks.modFor("Dancing Lights")).toBe(3);
    expect(hooks.modFor("Eldritch Blast")).toBeUndefined();
    expect(hooks.castingNote("Dancing Lights", "charisma", 2)).toBe("INT · +5 · DC 13");
    expect(hooks.castingNote("Dancing Lights", "intelligence", 2)).toBeNull();
    expect(hooks.castingNote("Eldritch Blast", "charisma", 2)).toBeNull();
  });

  it("R13: Agonizing Blast adds Charisma and Eldritch Spear adds range", () => {
    expect(hooks.damageBonus("Eldritch Blast")).toBe(4);
    expect(hooks.notesFor("Eldritch Blast")).toEqual([
      "Range +150 ft (Eldritch Spear)",
    ]);
    expect(hooks.damageBonus("Dancing Lights")).toBe(0);
  });
});
