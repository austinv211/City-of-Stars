import type {
  Ability,
  ChoiceGrant,
  FeatContent,
  LookupContent,
  SpellContent,
} from "./schema";
import type { BuiltCharacter, ChoiceOption, RulesetIndex } from "./types";

/**
 * Which values are legal for a choice. Feat and expertise options depend on
 * the character, so they read the previous build pass (`view`).
 */
export interface OptionContext {
  ruleset: RulesetIndex;
  view: BuiltCharacter;
  level: number;
  baseScores?: Partial<Record<Ability, number>>;
}

export class ChoiceOptions {
  constructor(private readonly ctx: OptionContext) {}

  for(choice: ChoiceGrant, path: string): ChoiceOption[] {
    if (choice.options) return this.optionOptions(choice, path);
    const from = choice.from;
    if (!from) return [];
    if ("list" in from)
      return from.list.map((key) => ({
        value: key,
        label: this.labelFor(choice, key),
      }));
    if ("skills" in from) return this.lookups("skill");
    if ("proficientSkills" in from) return this.proficientSkillOptions(path);
    if ("tools" in from) return this.lookups("tool", from.tools.category);
    if ("languages" in from) return this.lookups("language");
    if ("weapons" in from) return this.weaponOptions(from.weapons.tags);
    if ("abilities" in from)
      return from.abilities.map((a) => ({ value: a, label: capitalize(a) }));
    if ("feats" in from) return this.featOptions(from.feats.category, path);
    return this.spellOptions(from.spells);
  }

  /**
   * Named options, minus those whose prerequisites aren't met and those
   * another choice in the same group already took (unless repeatable).
   */
  private optionOptions(choice: ChoiceGrant, path: string): ChoiceOption[] {
    const groupPicks = this.ctx.view.optionPicks.filter(
      (p) => choice.group !== undefined && p.group === choice.group,
    );
    const takenElsewhere = new Set(
      groupPicks.filter((p) => p.path !== path).map((p) => p.key),
    );
    const picked = new Set(groupPicks.map((p) => p.key));
    return (choice.options ?? [])
      .filter((o) => o.repeatable === true || !takenElsewhere.has(o.key))
      .filter((o) => (o.prerequisite?.level ?? 0) <= this.ctx.level)
      .filter((o) => (o.prerequisite?.options ?? []).every((k) => picked.has(k)))
      .map((o) => ({ value: o.key, label: o.name }));
  }

  labelFor(choice: ChoiceGrant, key: string): string {
    const kind = {
      skill: "skill",
      tool: "tool",
      language: "language",
      "weapon-mastery": "weapon",
    } as const;
    const lookupKind = kind[choice.choose as keyof typeof kind] as
      LookupContent["kind"] | undefined;
    const found = lookupKind ? this.ctx.ruleset.get(lookupKind, key) : undefined;
    const fallback =
      this.ctx.ruleset.get("skill", key) ?? this.ctx.ruleset.get("tool", key);
    return found?.name ?? fallback?.name ?? key;
  }

  lookups(kind: LookupContent["kind"], category?: string): ChoiceOption[] {
    return this.ctx.ruleset
      .all(kind)
      .filter((l) => category === undefined || l.category === category)
      .map((l) => ({ value: l.key, label: l.name }));
  }

  private weaponOptions(tags: string[]): ChoiceOption[] {
    return this.ctx.ruleset
      .all("weapon")
      .filter((w) => w.tags.some((t) => tags.includes(t)))
      .map((w) => ({ value: w.key, label: w.name }));
  }

  /** Skills already proficient and not made expert by some other choice. */
  proficientSkillOptions(path: string): ChoiceOption[] {
    return Object.entries(this.ctx.view.skills)
      .filter(([, s]) => s?.expertiseVia.every((via) => via === path))
      .map(([key]) => ({
        value: key,
        label: this.ctx.ruleset.get("skill", key)?.name ?? key,
      }));
  }

  featOptions(category: string | string[], path: string): ChoiceOption[] {
    const categories = Array.isArray(category) ? category : [category];
    const takenElsewhere = new Set(
      this.ctx.view.feats.filter((f) => f.via !== path).map((f) => f.key),
    );
    return this.ctx.ruleset
      .all("feat")
      .filter((f) => categories.includes(f.category))
      .filter((f) => f.repeatable || !takenElsewhere.has(f.key))
      .filter((f) => this.meetsPrerequisite(f))
      .map((f) => ({ value: f.key, label: f.name }));
  }

  meetsPrerequisite(feat: FeatContent): boolean {
    const p = feat.prerequisite;
    if (!p) return true;
    return (
      (p.level ?? 0) <= this.ctx.level &&
      this.meetsAbilities(p.abilities) &&
      (p.features === undefined ||
        this.ctx.view.features.some((f) => p.features?.includes(f.name))) &&
      (p.armor === undefined || p.armor in this.ctx.view.armor)
    );
  }

  /** Final score = base + every bonus granted so far; any listed one may qualify. */
  private meetsAbilities(needs: { ability: Ability; min: number }[] | undefined) {
    const base = this.ctx.baseScores;
    if (!needs || !base) return true;
    return needs.some(
      ({ ability, min }) =>
        (base[ability] ?? 0) + (this.ctx.view.abilityBonuses[ability] ?? 0) >= min,
    );
  }

  spellOptions(filter: {
    list: string | string[];
    level?: number;
    minLevel?: number;
    maxLevel?: number;
    school?: string[];
    ritual?: boolean;
  }): ChoiceOption[] {
    const lists = Array.isArray(filter.list) ? filter.list : [filter.list];
    const matches = (s: SpellContent) =>
      s.classes.some((c) => lists.includes(c)) &&
      (filter.minLevel === undefined || s.level >= filter.minLevel) &&
      (filter.level === undefined || s.level === filter.level) &&
      (filter.maxLevel === undefined || s.level <= filter.maxLevel) &&
      (filter.school === undefined || filter.school.includes(s.school)) &&
      (filter.ritual === undefined || s.ritual === filter.ritual);
    return this.ctx.ruleset
      .all("spell")
      .filter(matches)
      .map((s) => ({ value: s.key, label: s.name }));
  }
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
