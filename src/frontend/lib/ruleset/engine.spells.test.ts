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

  it("R2: a Wizard prepares four of its spellbook spells, and those are prepared", () => {
    const book = [
      "alarm",
      "burning-hands",
      "charm-person",
      "color-spray",
      "shield",
      "sleep",
    ];
    const b = buildCharacter(ruleset, sageWizard, {
      ...magicInitiate,
      "class:wizard/spells-1": book,
      "class:wizard/prepare-1": ["shield", "sleep", "alarm", "burning-hands"],
    });
    const prepare = b.choices.find((c) => c.path === "class:wizard/prepare-1");
    expect(prepare).toMatchObject({ choose: "prepared-spell", count: 4, remaining: 0 });
    expect(prepare?.options.map((o) => o.value).sort()).toEqual([...book].sort());
    const prepared = (key: string) =>
      b.spells.some((s) => s.key === key && s.alwaysPrepared);
    expect(prepared("shield")).toBe(true);
    expect(prepared("color-spray")).toBe(false);
  });

  it("R3: a spell prepared at an earlier level isn't offered to prepare again", () => {
    const b = buildCharacter(
      ruleset,
      { ...sageWizard, level: 2 },
      {
        ...magicInitiate,
        "class:wizard/spells-1": [
          "alarm",
          "burning-hands",
          "charm-person",
          "color-spray",
          "shield",
          "sleep",
        ],
        "class:wizard/prepare-1": ["shield", "sleep", "alarm", "burning-hands"],
        "class:wizard/spells-2": ["grease", "jump"],
      },
    );
    const next = options(b, "class:wizard/prepare-2");
    expect(next).not.toContain("shield");
    expect(next).toEqual(expect.arrayContaining(["charm-person", "grease"]));
  });

  it("R2: spell options carry their facts for the picker", () => {
    const b = buildCharacter(ruleset, sageWizard, magicInitiate);
    const fireBolt = b.choices
      .find((c) => c.path === "class:wizard/cantrips-1")
      ?.options.find((o) => o.value === "ray-of-frost");
    expect(fireBolt?.spell).toMatchObject({
      level: 0,
      school: "evocation",
      damage: "1d8 cold",
    });
    expect(fireBolt?.hint).not.toMatch(/[*_]/);
  });
});
