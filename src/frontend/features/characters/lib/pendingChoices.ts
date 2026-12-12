import { buildCharacter } from "@/lib/ruleset/engine";
import type {
  BuiltCharacter,
  ChoiceState,
  Decisions,
  RulesetIndex,
  Selection,
} from "@/lib/ruleset/engine";
import type { CharacterHoldings } from "./buildSync";

/**
 * Which choices the sheet asks about (decision 0006). Starting equipment only
 * means something at creation, and ability increases were already folded
 * into an existing character's scores, which a sync never writes.
 */
function asked(c: ChoiceState): boolean {
  return !c.path.endsWith("/equipment") && c.choose !== "ability";
}

export function promptChoices(built: BuiltCharacter): ChoiceState[] {
  return built.choices.filter((c) => asked(c) && c.remaining > 0);
}

/** What the sheet already holds that a choice of this kind could have picked. */
function heldLabels(choose: ChoiceState["choose"], h: CharacterHoldings): string[] {
  switch (choose) {
    case "skill":
    case "skill-or-expertise":
      return h.skills.map((s) => s.skill);
    case "expertise":
      return h.skills.filter((s) => s.is_expertise).map((s) => s.skill);
    case "skill-or-tool":
      return [...h.skills.map((s) => s.skill), ...h.tools];
    case "tool":
      return h.tools;
    case "language":
      return h.languages;
    case "feat":
      return h.features;
    case "spell":
      return h.spells;
    case "prepared-spell":
      return h.preparedSpells;
    default:
      return [];
  }
}

/**
 * For a character made before builds: treat what's on the sheet as the
 * picks it stands for, so the prompt only asks about real gaps. Repeats
 * until stable, since a picked feat can open choices of its own.
 */
export function inferDecisions(
  ruleset: RulesetIndex,
  selection: Selection,
  decisions: Decisions,
  holdings: CharacterHoldings,
): Decisions {
  let current = decisions;
  for (let pass = 0; pass < 5; pass++) {
    const built = buildCharacter(ruleset, selection, current);
    const next = { ...current };
    for (const c of built.choices) {
      if (!asked(c) || c.remaining === 0) continue;
      const held = new Set(heldLabels(c.choose, holdings).map((l) => l.toLowerCase()));
      const found = c.options
        .filter((o) => !c.picked.includes(o.value) && held.has(o.label.toLowerCase()))
        .map((o) => o.value)
        .slice(0, c.remaining);
      if (found.length) next[c.path] = [...c.picked, ...found];
    }
    if (JSON.stringify(next) === JSON.stringify(current)) return current;
    current = next;
  }
  return current;
}
