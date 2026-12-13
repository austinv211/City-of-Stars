import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "./disk";
import { buildCharacter, indexContent, type Decisions, type Selection } from "./engine";
import { findDanglingReferences } from "./references";
import type { BackgroundContent } from "./schema";

const { content, errors } = loadRulesetFromDisk("dnd-2024");
const ruleset = indexContent(content);
const all = <K extends Parameters<typeof ruleset.all>[0]>(kind: K) => ruleset.all(kind);

/** +2/+1 on the background's first two abilities. */
const bgAbilities = (bg: BackgroundContent) => ({
  [bg.abilityOptions[0]]: 2,
  [bg.abilityOptions[1]]: 1,
});

/**
 * Make every pending choice with its first offered options, one choice per
 * rebuild like a player working down the list. Fails if a choice ever offers
 * fewer options than it needs: that is exactly an "unpickable choice" (R3).
 */
function resolveEverything(selection: Selection) {
  const decisions: Decisions = {};
  for (let round = 0; round < 300; round++) {
    const built = buildCharacter(ruleset, selection, decisions);
    if (built.pending.length === 0) return { built, decisions };
    const next = built.pending[0];
    const already = decisions[next.path] ?? [];
    const fresh = next.options
      .map((o) => o.value)
      .filter((v) => next.choose === "ability" || !already.includes(v));
    if (fresh.length < next.remaining) {
      throw new Error(
        `${next.path} needs ${String(next.remaining)} but only ${String(fresh.length)} legal options`,
      );
    }
    decisions[next.path] = [...already, ...fresh.slice(0, next.remaining)];
  }
  throw new Error(`choices never settled for ${JSON.stringify(selection)}`);
}

describe("ruleset content files", () => {
  it("R7: every entry matches the schema", () => {
    expect(errors).toEqual([]);
  });

  it("R7: keys are unique within each kind", () => {
    const seen = new Set<string>();
    const dupes = content
      .map((c) => `${c.kind}:${c.key}`)
      .filter((id) => seen.has(id) || !seen.add(id));
    expect(dupes).toEqual([]);
  });

  it("R7: every reference to a skill, tool, feat, spell, weapon or class exists", () => {
    expect(findDanglingReferences(ruleset, content)).toEqual([]);
  });

  it("R7: has every player option the PHB offers (decision 0007)", () => {
    expect(all("species")).toHaveLength(10);
    expect(all("background")).toHaveLength(16);
    expect(all("class")).toHaveLength(12);
    expect(all("subclass")).toHaveLength(48);
  });
});

describe("every level-1 character resolves (R1, R3)", () => {
  for (const cls of all("class")) {
    it(`R3: ${cls.name} with every species and background`, () => {
      for (const species of all("species")) {
        for (const background of all("background")) {
          const selection: Selection = {
            species: species.key,
            background: background.key,
            class: cls.key,
            subclass: null,
            level: 1,
            backgroundAbilities: bgAbilities(background),
          };
          const { built } = resolveEverything(selection);
          expect(built.errors, `${species.key}/${background.key}/${cls.key}`).toEqual(
            [],
          );
        }
      }
      // Every species × background, fully resolved: a few seconds per class.
    }, 20_000);
  }
});

describe("every class and subclass resolves at every level (R3)", () => {
  for (const subclass of all("subclass")) {
    it(`R3: ${subclass.class} / ${subclass.name}, levels 1–20`, () => {
      const cls = ruleset.get("class", subclass.class);
      expect(cls).toBeDefined();
      const background = all("background")[0];
      for (let level = 1; level <= 20; level++) {
        const selection: Selection = {
          species: "human",
          background: background.key,
          class: subclass.class,
          subclass: level >= (cls?.subclassLevel ?? 3) ? subclass.key : null,
          level,
          backgroundAbilities: bgAbilities(background),
        };
        const { built } = resolveEverything(selection);
        expect(built.errors, `${subclass.key} level ${String(level)}`).toEqual([]);
      }
      // Twenty full builds with every choice resolved take 3-5 s alone.
    }, 20_000);
  }
});
