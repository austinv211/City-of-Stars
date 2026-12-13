import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import {
  buildCharacter,
  indexContent,
  type Decisions,
  type Selection,
} from "@/lib/ruleset/engine";
import { choiceHome } from "./choiceHome";

/** Every choice in the content shows somewhere on the sheet (plan feature-choices, R5). */

const ruleset = indexContent(loadRulesetFromDisk("dnd-2024").content);

function* everyBuild(): Generator<Selection> {
  const base = { level: 20, backgroundAbilities: {} };
  for (const cls of ruleset.all("class"))
    for (const sub of [
      null,
      ...ruleset.all("subclass").filter((s) => s.class === cls.key),
    ])
      yield {
        ...base,
        species: "human",
        background: "sage",
        class: cls.key,
        subclass: sub?.key ?? null,
      };
  for (const species of ruleset.all("species"))
    yield {
      ...base,
      species: species.key,
      background: "sage",
      class: "fighter",
      subclass: null,
    };
  for (const bg of ruleset.all("background"))
    yield {
      ...base,
      species: "human",
      background: bg.key,
      class: "fighter",
      subclass: null,
    };
}

describe("choiceHome", () => {
  it("R5: every choice belongs to a feature row or a named group", () => {
    const homeless = new Set<string>();
    const check = (selection: Selection, decisions: Decisions) => {
      const built = buildCharacter(ruleset, selection, decisions);
      for (const c of built.choices)
        if (!choiceHome(c, built.features)) homeless.add(`${c.source} | ${c.label}`);
      return built;
    };
    for (const selection of everyBuild()) {
      // Sub-choices only appear once their option is picked (Thaumaturge's cantrip).
      for (const c of check(selection, {}).choices)
        if (c.choose === "option")
          for (const o of c.options) check(selection, { [c.path]: [o.value] });
    }
    expect([...homeless].sort().join("\n")).toBe("");
  }, 30_000);

  it("R5: a choice whose label names its feature finds the row", () => {
    const features = [
      { source: "Class: Warlock", name: "Mystic Arcanum", description: "", level: 11 },
    ];
    const choice = {
      path: "class:warlock/mystic-arcanum-6",
      label: "Mystic Arcanum (level 6)",
      source: "Class: Warlock",
    };
    expect(choiceHome(choice, features as never)).toEqual({
      kind: "row",
      source: "Class: Warlock",
      name: "Mystic Arcanum",
    });
  });
});
