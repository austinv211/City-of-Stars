import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { buildCharacter, indexContent, type Selection } from "@/lib/ruleset/engine";
import { EMPTY_HOLDINGS, planSync } from "./buildSync";
import { planLevelSync } from "./levelSync";
import { inferDecisions } from "./pendingChoices";
import { preparedOutsideLimit } from "./preparedLimit";

/** Preparing a Wizard's spellbook spells, from creation to the sheet (decision 0010). */

const ruleset = indexContent(loadRulesetFromDisk("dnd-2024").content);
const wizard: Selection = {
  species: "human",
  background: "sage",
  class: "wizard",
  subclass: null,
  level: 1,
  backgroundAbilities: { intelligence: 2, constitution: 1 },
};
const book = [
  "alarm",
  "burning-hands",
  "charm-person",
  "color-spray",
  "shield",
  "sleep",
];
const level1 = {
  "background:sage:magic-initiate-wizard/cantrips": ["fire-bolt", "light"],
  "background:sage:magic-initiate-wizard/spell": ["magic-missile"],
  "class:wizard/spells-1": book,
  "class:wizard/prepare-1": ["shield", "sleep", "alarm", "burning-hands"],
};

describe("prepared spells", () => {
  it("R2: a new Wizard's chosen four are stored prepared, the rest of the book not", () => {
    const plan = planSync(
      buildCharacter(ruleset, wizard, level1),
      ruleset,
      EMPTY_HOLDINGS,
    );
    const prepared = (name: string) =>
      plan.spells.find((s) => s.name === name)?.is_prepared;
    expect(prepared("Shield")).toBe(true);
    expect(prepared("Charm Person")).toBe(false);
    expect(plan.prepare).toEqual([]);
  });

  it("R3: levelling up prepares a spell already in the book", () => {
    const before = buildCharacter(ruleset, wizard, level1);
    const after = buildCharacter(
      ruleset,
      { ...wizard, level: 2 },
      {
        ...level1,
        "class:wizard/spells-2": ["grease", "jump"],
        "class:wizard/prepare-2": ["charm-person"],
      },
    );
    const plan = planLevelSync(before, after, ruleset, EMPTY_HOLDINGS);
    expect(plan.prepare).toEqual(["Charm Person"]);
    expect(plan.spells.map((s) => s.name).sort()).toEqual(["Grease", "Jump"]);
  });

  it("R6: a Wizard made before builds counts its prepared spells as prepared picks", () => {
    const decisions = inferDecisions(
      ruleset,
      wizard,
      {},
      {
        ...EMPTY_HOLDINGS,
        spells: [
          "Fire Bolt",
          "Light",
          "Magic Missile",
          "Alarm",
          "Burning Hands",
          "Charm Person",
          "Color Spray",
          "Shield",
          "Sleep",
        ],
        preparedSpells: ["Magic Missile", "Shield", "Sleep", "Alarm", "Burning Hands"],
      },
    );
    // Old sheets don't say which feature gave a spell, so only check that
    // the four inferred picks are all ones the sheet has prepared.
    const picks = decisions["class:wizard/prepare-1"] ?? [];
    expect(picks).toHaveLength(4);
    for (const key of picks)
      expect(["magic-missile", "shield", "sleep", "alarm", "burning-hands"]).toContain(
        key,
      );
  });

  it("R4: a feat's spell doesn't count toward the Wizard's prepared limit; the four picks do", () => {
    const outside = preparedOutsideLimit(
      ruleset,
      buildCharacter(ruleset, wizard, level1),
    );
    expect([...outside]).toEqual(["magic missile"]);
  });

  it("R4: a spell the class always has prepared doesn't count either (Ranger's Hunter's Mark)", () => {
    const ranger = { ...wizard, class: "ranger", background: "soldier" };
    const outside = preparedOutsideLimit(
      ruleset,
      buildCharacter(ruleset, ranger, {
        "class:ranger/spells-1": ["cure-wounds", "ensnaring-strike"],
      }),
    );
    expect(outside.has("hunter's mark")).toBe(true);
    expect(outside.has("cure wounds")).toBe(false);
  });
});
