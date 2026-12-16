import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "./disk";
import { buildCharacter, indexContent } from "./engine";
import { formLabel } from "./wildShape";

/** Wild Shape's known forms (plan choices-follow-ups R1; decision 0020). */

const ruleset = indexContent(loadRulesetFromDisk("dnd-2024").content);
const druid = (level: number) =>
  buildCharacter(
    ruleset,
    {
      species: "human",
      background: "sage",
      class: "druid",
      subclass: null,
      level,
      backgroundAbilities: {},
    },
    {},
  );
const formChoices = (level: number) =>
  druid(level).choices.filter((c) => c.path.startsWith("class:druid/wild-shape-forms"));
const crOf = (key: string) => {
  const cr = ruleset.get("monster", key)?.cr ?? "99";
  const [n, d] = cr.split("/").map(Number);
  return d ? n / d : n;
};

describe("form labels", () => {
  it("Wild Forms R6: a form reads as its creature; a hybrid says so", () => {
    const nameOf = (key: string) => ruleset.get("monster", key)?.name;
    expect(formLabel(nameOf, "owlbear")).toBe("Owlbear");
    expect(formLabel(nameOf, "hybrid:giant-spider")).toBe("Giant Spider hybrid");
    expect(formLabel(nameOf, "no-such-beast")).toBe("no-such-beast");
  });
});

describe("Wild Shape forms", () => {
  it("R1: known forms follow the Beast Shapes table: 4, 6, 8", () => {
    const count = (level: number) =>
      formChoices(level).reduce((t, c) => t + c.count, 0);
    expect(count(1)).toBe(0);
    expect(count(2)).toBe(4);
    expect(count(4)).toBe(6);
    expect(count(8)).toBe(8);
  });

  it("R1: options are Beasts up to the level's CR, with Fly Speed from level 8", () => {
    const options = (level: number) =>
      formChoices(level)[0].options.map((o) => o.value);
    expect(options(2)).toEqual(expect.arrayContaining(["wolf", "rat", "spider"]));
    expect(Math.max(...options(2).map(crOf))).toBe(0.25);
    expect(options(2)).not.toContain("eagle");
    expect(Math.max(...options(4).map(crOf))).toBe(0.5);
    expect(options(8)).toContain("eagle");
    expect(Math.max(...options(8).map(crOf))).toBe(1);
    expect(
      options(8).every((k) => ruleset.get("monster", k)?.type.startsWith("Beast")),
    ).toBe(true);
  });

  it("R1: each option says what the form is", () => {
    const wolf = formChoices(2)[0].options.find((o) => o.value === "wolf");
    expect(wolf).toMatchObject({
      label: "Wolf",
      hint: "Medium · CR 1/4 · AC 12 · HP 11 · 40 ft.",
    });
  });
});
