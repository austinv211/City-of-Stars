import type { ChoiceGrant, Content, ContentKind, FixedGrant, Grant } from "./schema";
import type { RulesetIndex } from "./types";

/**
 * Every key a content entry points at (a feat, a spell, a skill…) must exist.
 * Returns one message per dangling reference. Used by the content tests and by
 * scripts/ruleset/sync.ts before it writes a migration.
 */

const ABILITY_KEYS = new Set([
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
]);

/** Fixed grant type → the content kind its value names. */
const FIXED_REFS: Partial<Record<Grant["type"], ContentKind>> = {
  skill: "skill",
  expertise: "skill",
  tool: "tool",
  language: "language",
  feat: "feat",
  spell: "spell",
  "weapon-mastery": "weapon",
};

/** Choice type → the content kind its list values name. */
const CHOICE_REFS: Partial<Record<ChoiceGrant["choose"], ContentKind>> = {
  skill: "skill",
  expertise: "skill",
  "skill-or-expertise": "skill",
  tool: "tool",
  language: "language",
  feat: "feat",
  spell: "spell",
  "weapon-mastery": "weapon",
};

export function findDanglingReferences(
  index: RulesetIndex,
  items: readonly Content[],
): string[] {
  const problems: string[] = [];
  const has = (kind: ContentKind, key: string) => index.get(kind, key) !== undefined;

  function checkFixed(g: FixedGrant, where: string) {
    const kind = FIXED_REFS[g.type];
    if (kind && !has(kind, g.value))
      problems.push(`${where}: ${g.type} "${g.value}" not found`);
    if ((g.type === "save" || g.type === "ability") && !ABILITY_KEYS.has(g.value)) {
      problems.push(`${where}: ${g.type} "${g.value}" is not an ability`);
    }
  }

  function listValueExists(g: ChoiceGrant, value: string): boolean {
    const kind = CHOICE_REFS[g.choose];
    if (kind) return has(kind, value);
    return g.choose === "skill-or-tool" && (has("skill", value) || has("tool", value));
  }

  function checkChoice(g: ChoiceGrant, where: string) {
    const at = `${where}/${g.id}`;
    const from = g.from;
    if (from && "list" in from) {
      for (const value of from.list.filter((v) => !listValueExists(g, v))) {
        problems.push(`${at}: option "${value}" not found`);
      }
    }
    if (from && "spells" in from) {
      for (const list of [from.spells.list].flat().filter((l) => !has("class", l))) {
        problems.push(`${at}: spell list "${list}" is not a class`);
      }
    }
    for (const option of g.options ?? [])
      checkGrants(option.grants, `${at}:${option.key}`);
  }

  function checkGrants(grants: readonly Grant[], where: string) {
    for (const g of grants) {
      if (g.type === "choice") checkChoice(g, where);
      else checkFixed(g, where);
    }
  }

  for (const item of items) {
    const where = `${item.kind}:${item.key}`;
    if ("grants" in item) checkGrants(item.grants, where);
    if (item.kind === "subclass" && !has("class", item.class))
      problems.push(`${where}: class "${item.class}" not found`);
    if (item.kind === "spell") {
      for (const c of item.classes)
        if (!has("class", c)) problems.push(`${where}: class "${c}" not found`);
    }
  }
  return problems;
}
