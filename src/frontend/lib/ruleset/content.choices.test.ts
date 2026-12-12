import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "./disk";
import type { Grant } from "./schema";

/**
 * Every pick tells the player what it does (plan feature-choices, R12).
 * Starting-equipment bundles are left out: their options list the items.
 */
const { content } = loadRulesetFromDisk("dnd-2024");

type ChoiceGrant = Extract<Grant, { type: "choice" }>;

function* choicesIn(
  grants: readonly Grant[] | undefined,
  where: string,
): Generator<[string, ChoiceGrant]> {
  for (const g of grants ?? []) {
    if (g.type !== "choice") continue;
    yield [where, g];
    for (const o of g.options ?? []) yield* choicesIn(o.grants, `${where} > ${o.name}`);
  }
}

function* everyChoice(): Generator<[string, ChoiceGrant]> {
  for (const item of content) {
    if (!("grants" in item)) continue;
    yield* choicesIn(item.grants, `${item.kind}:${item.key}`);
  }
}

describe("choice options explain themselves", () => {
  it("R12: every named option has a summary", () => {
    const missing = new Set<string>();
    for (const [where, choice] of everyChoice()) {
      if (choice.id === "equipment") continue;
      for (const o of choice.options ?? []) {
        if (!o.summary?.trim()) missing.add(`${where} / ${choice.label} / ${o.name}`);
      }
    }
    expect([...missing]).toEqual([]);
  });

  it("R12: every feat has a summary", () => {
    const missing = content
      .filter((c) => c.kind === "feat")
      .filter((f) => !f.summary.trim())
      .map((f) => f.key);
    expect(missing).toEqual([]);
  });
});
