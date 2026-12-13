import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { buildCharacter, indexContent, type Decisions } from "@/lib/ruleset/engine";
import { placeChoices, rowKey, shownOnSheet, unsavedPicks } from "./sheetChoices";

/** What the sheet shows of a build's choices (plan feature-choices, R1, R3, R5). */

const ruleset = indexContent(loadRulesetFromDisk("dnd-2024").content);
const fighter = (decisions: Decisions) =>
  buildCharacter(
    ruleset,
    {
      species: "human",
      background: "soldier",
      class: "fighter",
      subclass: null,
      level: 4,
      backgroundAbilities: { strength: 2, constitution: 1 },
    },
    decisions,
  );
const INCREASE = "class:fighter/asi-4:ability-score-improvement/increase";

describe("shownOnSheet", () => {
  it("R3: a legacy ASI whose increase was never recorded isn't asked again", () => {
    const legacy = fighter({ "class:fighter/asi-4": ["ability-score-improvement"] });
    const increase = legacy.choices.find((c) => c.path === INCREASE);
    expect(increase && shownOnSheet(increase, legacy)).toBe(false);
  });

  it("R3: a recorded increase can be changed, and a newly picked ASI asks for one", () => {
    const recorded = fighter({
      "class:fighter/asi-4": ["ability-score-improvement"],
      [INCREASE]: ["strength", "strength"],
    });
    const increase = recorded.choices.find((c) => c.path === INCREASE);
    expect(increase && shownOnSheet(increase, recorded)).toBe(true);

    const before = fighter({ "class:fighter/asi-4": ["alert"] });
    const after = fighter({ "class:fighter/asi-4": ["ability-score-improvement"] });
    const opened = after.choices.find((c) => c.path === INCREASE);
    expect(opened && shownOnSheet(opened, before)).toBe(true);
  });

  it("R1: starting equipment isn't a sheet pick", () => {
    const built = fighter({});
    expect(
      built.choices.filter((c) => shownOnSheet(c, built)).map((c) => c.path),
    ).not.toContain("class:fighter/equipment");
  });
});

describe("placeChoices", () => {
  it("R1, R5: Fighting Style goes in its row, the ASI in Feats, skills in Starting picks", () => {
    const built = fighter({});
    const { rows, groups } = placeChoices(built.choices, built.features);
    expect(rows.get(rowKey("class", "Fighting Style"))?.map((c) => c.path)).toEqual([
      "class:fighter/fighting-style",
    ]);
    expect(groups.get("Feats")?.map((c) => c.path)).toContain("class:fighter/asi-4");
    expect(groups.get("Starting picks")?.map((c) => c.path)).toContain(
      "class:fighter/skills",
    );
  });
});

describe("unsavedPicks", () => {
  it("R10: counts only picks that differ from the stored build", () => {
    const stored = { a: ["x"], b: ["y"] };
    expect(unsavedPicks({ a: ["x"], b: ["z"], c: ["w"] }, stored)).toBe(2);
  });
});
