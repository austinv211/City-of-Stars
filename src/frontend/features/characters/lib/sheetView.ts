import type { Build } from "@/lib/ruleset/build";
import {
  buildCharacter,
  type Decisions,
  type RulesetIndex,
} from "@/lib/ruleset/engine";
import { planSync, type CharacterHoldings } from "./buildSync";
import { describeSync } from "./describeSync";
import { promptChoices } from "./pendingChoices";
import { placeChoices, shownOnSheet } from "./sheetChoices";

/**
 * The sheet's builds before and after the draft: the prompt's open choices,
 * every choice placed in its row or group, and the fixed grants missing from
 * the sheet (decisions 0006, 0015).
 */
export function sheetView(
  ruleset: RulesetIndex,
  stored: Build,
  holdings: CharacterHoldings,
  draft: Decisions,
  subclass: string | null,
) {
  const before = buildCharacter(ruleset, stored.selection, stored.decisions);
  const selection = {
    ...stored.selection,
    subclass: stored.selection.subclass ?? subclass,
  };
  const after = buildCharacter(ruleset, selection, { ...stored.decisions, ...draft });
  // Keep a choice on screen once it's filled, and show sub-choices it opens.
  const open = new Set(promptChoices(before).map((c) => c.path));
  const had = new Set(before.choices.map((c) => c.path));
  const choices = after.choices.filter(
    (c) => open.has(c.path) || (!had.has(c.path) && promptChoices(after).includes(c)),
  );
  const missingPlan = planSync(before, ruleset, holdings);
  return {
    before,
    after,
    selection,
    choices,
    placed: placeChoices(
      after.choices.filter((c) => shownOnSheet(c, before)),
      after.features,
    ),
    missing: describeSync(missingPlan, holdings),
    missingPlan,
  };
}
