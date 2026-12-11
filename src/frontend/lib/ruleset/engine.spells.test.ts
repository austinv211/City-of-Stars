import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "./disk";
import { buildCharacter, indexContent, type Decisions, type Selection } from "./engine";

/** Spell picks against the real 2024 content: what starts prepared, and no doubles. */

const ruleset = indexContent(loadRulesetFromDisk("dnd-2024").content);

const sageWizard: Selection = {
  species: "human",
  background: "sage",
  class: "wizard",
  subclass: null,
  level: 1,
  backgroundAbilities: { intelligence: 2, constitution: 1 },
};

const magicInitiate: Decisions = {
  "background:sage:magic-initiate-wizard/cantrips": ["fire-bolt", "light"],
  "background:sage:magic-initiate-wizard/spell": ["magic-missile"],
};

const options = (b: ReturnType<typeof buildCharacter>, path: string) =>
  b.choices.find((c) => c.path === path)?.options.map((o) => o.value) ?? [];

describe("buildCharacter spell picks", () => {
  it("R2: a Wizard's spellbook picks aren't all prepared; Magic Initiate's spell is", () => {
    const b = buildCharacter(ruleset, sageWizard, {
      ...magicInitiate,
      "class:wizard/spells-1": [
        "alarm",
        "burning-hands",
        "charm-person",
        "color-spray",
        "shield",
        "sleep",
      ],
    });
    const prepared = (key: string) =>
      b.spells.find((s) => s.key === key)?.alwaysPrepared;
    expect(prepared("alarm")).toBe(false);
    expect(prepared("magic-missile")).toBe(true);
  });

  it("R2: a Cleric's prepared-spell picks start prepared", () => {
    const b = buildCharacter(
      ruleset,
      {
        ...sageWizard,
        class: "cleric",
        background: "acolyte",
        backgroundAbilities: { wisdom: 2, intelligence: 1 },
      },
      {
        "class:cleric/spells-1": [
          "bless",
          "cure-wounds",
          "guiding-bolt",
          "healing-word",
        ],
      },
    );
    expect(b.spells.find((s) => s.key === "bless")?.alwaysPrepared).toBe(true);
  });

  it("R3: class spell choices leave out spells the character already has", () => {
    const b = buildCharacter(ruleset, sageWizard, magicInitiate);
    expect(options(b, "class:wizard/cantrips-1")).not.toContain("fire-bolt");
    expect(options(b, "class:wizard/cantrips-1")).toContain("ray-of-frost");
    expect(options(b, "class:wizard/spells-1")).not.toContain("magic-missile");
  });
});
