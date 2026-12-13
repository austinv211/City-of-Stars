import { describe, expect, it } from "vitest";
import { buildCharacter, indexContent, type Decisions } from "./engine";
import { content } from "./engine.fixtures";
import { spellCastingAbility } from "./effects";
import { select } from "./engine.test-helpers";
import { Content, type ContentInput } from "./schema";

/** Effect grants (decision 0019; plan feature-choices, R13). */

const src = { book: "test", section: "test", confidence: "srd" as const };

const extra: ContentInput[] = [
  {
    kind: "background",
    key: "tester",
    name: "Tester",
    summary: "",
    source: src,
    abilityOptions: ["dexterity", "intelligence", "wisdom"],
    grants: [{ type: "feat", value: "test-feat" }],
  },
  {
    kind: "feat",
    key: "test-feat",
    name: "Test Feat",
    summary: "",
    source: src,
    category: "origin",
    grants: [
      { type: "effect", value: "initiative", per: "pb" },
      { type: "effect", value: "speed-as-walk", mode: "climb" },
      { type: "sense", value: "darkvision", amount: 60, mode: "bonus" },
      { type: "resource", value: "Luck Points", per: "pb" },
      {
        type: "choice",
        id: "ability",
        choose: "ability",
        count: 1,
        label: "Ability Score Increase",
        from: { abilities: ["intelligence", "wisdom", "charisma"] },
      },
      { type: "spell", value: "bless" },
      {
        type: "choice",
        id: "cantrips",
        choose: "spell",
        count: 2,
        label: "Cantrips",
        from: { spells: { list: "wizard", level: 0 } },
      },
      { type: "effect", value: "casting-ability", abilityFrom: "ability" },
      {
        type: "choice",
        id: "pact",
        choose: "option",
        count: 1,
        label: "Pact",
        options: [
          {
            key: "blast",
            name: "Blast",
            summary: "Add Charisma to a cantrip's damage.",
            grants: [
              {
                type: "choice",
                id: "cantrip",
                choose: "spell-target",
                count: 1,
                label: "Cantrip",
                from: {
                  knownSpells: { under: "background:tester", level: 0, damage: true },
                },
              },
              {
                type: "effect",
                value: "spell-damage",
                ability: "charisma",
                spellsFrom: "cantrip",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    kind: "species",
    key: "lineaged",
    name: "Lineaged",
    summary: "",
    source: src,
    creatureType: "Humanoid",
    sizes: ["Medium"],
    speed: 30,
    grants: [
      {
        type: "choice",
        id: "lineage",
        choose: "option",
        count: 1,
        label: "Lineage",
        options: [
          {
            key: "bright",
            name: "Bright",
            summary: "Light.",
            grants: [{ type: "spell", value: "light" }],
          },
        ],
      },
      {
        type: "choice",
        id: "spellcasting-ability",
        choose: "option",
        count: 1,
        label: "Lineage spellcasting ability",
        options: (["intelligence", "wisdom"] as const).map((a) => ({
          key: a,
          name: a,
          summary: `Cast lineage spells with ${a}.`,
          grants: [
            { type: "effect", value: "casting-ability", ability: a, scope: "owner" },
          ],
        })),
      },
    ],
  },
];

const ruleset = indexContent([...content, ...extra.map((c) => Content.parse(c))]);
const tester = (level: number, decisions: Decisions = {}) =>
  buildCharacter(
    ruleset,
    select({
      background: "tester",
      backgroundAbilities: { dexterity: 2, intelligence: 1 },
      level,
    }),
    decisions,
  );

describe("effect grants", () => {
  it("R13: an effect per Proficiency Bonus scales with level", () => {
    expect(tester(1).effects.find((e) => e.kind === "initiative")?.amount).toBe(2);
    expect(tester(5).effects.find((e) => e.kind === "initiative")?.amount).toBe(3);
  });

  it("R13: a climb speed equal to walking speed follows the walking speed", () => {
    const built = tester(1);
    expect(built.speeds.climb).toBe(built.speed);
    expect(built.speed).toBeGreaterThan(0);
  });

  it("R13: a sense bonus adds to the range the character already has", () => {
    // The fixture elf has Darkvision 60; Owl-style +60 makes it 120.
    expect(tester(1).senses.darkvision).toBe(120);
    const human = buildCharacter(
      ruleset,
      select({ species: "human", background: "tester", level: 1 }),
      { "species:human/size": ["medium"] },
    );
    expect(human.senses.darkvision).toBe(60);
  });

  it("R13: a resource per Proficiency Bonus gets the bonus as its maximum", () => {
    expect(tester(9).resources).toContainEqual(
      expect.objectContaining({ name: "Luck Points", max: 4 }),
    );
  });

  it("R13: a feat's spells use the ability its own increase picked", () => {
    const built = tester(1, {
      "background:tester:test-feat/ability": ["wisdom"],
    });
    expect(spellCastingAbility(built, "bless")).toBe("wisdom");
  });

  it("R13: an effect can target the spell a sibling choice picked", () => {
    const feat = "background:tester:test-feat";
    const decisions = {
      [`${feat}/cantrips`]: ["light", "fire-bolt"],
      [`${feat}/pact`]: ["blast"],
    };
    const open = tester(1, decisions);
    const offered = open.choices.find((c) => c.path === `${feat}/pact:blast/cantrip`);
    // Only known cantrips that deal damage: Fire Bolt, not Light.
    expect(offered?.options.map((o) => o.value)).toEqual(["fire-bolt"]);

    const built = tester(1, {
      ...decisions,
      [`${feat}/pact:blast/cantrip`]: ["fire-bolt"],
    });
    const effect = built.effects.find((e) => e.kind === "spell-damage");
    expect(effect).toMatchObject({ ability: "charisma", spells: ["fire-bolt"] });
  });

  it("R13: an option whose spell pick would have nothing to target isn't offered", () => {
    const feat = "background:tester:test-feat";
    const built = tester(1, { [`${feat}/cantrips`]: ["light"] });
    const pact = built.choices.find((c) => c.path === `${feat}/pact`);
    expect(pact?.options.map((o) => o.value)).toEqual([]);
  });

  it("R13: a lineage's spellcasting ability applies to that lineage's spells", () => {
    const built = buildCharacter(ruleset, select({ species: "lineaged" }), {
      "species:lineaged/lineage": ["bright"],
      "species:lineaged/spellcasting-ability": ["intelligence"],
    });
    expect(spellCastingAbility(built, "light")).toBe("intelligence");
    expect(spellCastingAbility(built, "bless")).toBeNull();
  });

  it("R13: unknown effect kinds are rejected", () => {
    const bad = { ...extra[1], grants: [{ type: "effect", value: "fly-forever" }] };
    expect(() => Content.parse(bad)).toThrow();
  });
});

describe("size", () => {
  it("R13: a species with two sizes asks for one, and the pick sets the size", () => {
    const open = buildCharacter(ruleset, select({ species: "human" }), {});
    const choice = open.choices.find((c) => c.path === "species:human/size");
    expect(choice?.options.map((o) => o.label)).toEqual(["Small", "Medium"]);

    const small = buildCharacter(ruleset, select({ species: "human" }), {
      "species:human/size": ["small"],
    });
    expect(small.size).toBe("Small");
  });

  it("R13: a species with one size has no size choice", () => {
    const built = buildCharacter(ruleset, select(), {});
    expect(built.choices.some((c) => c.path.endsWith("/size"))).toBe(false);
    expect(built.size).toBe("Medium");
  });
});
