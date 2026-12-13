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
  /** What this build pass has applied so far, i.e. everything before this choice. */
  current: BuiltCharacter;
  level: number;
  baseScores?: Partial<Record<Ability, number>>;
}

/** Choice types whose picks would be wasted if already held from elsewhere. */
const HOLDINGS = {
  skill: ["skills"],
  tool: ["tools"],
  language: ["languages"],
  "skill-or-tool": ["skills", "tools"],
} as const;

type Holding = "skills" | "tools" | "languages" | "saves";

export class ChoiceOptions {
  constructor(private readonly ctx: OptionContext) {}

  /**
   * Legal values for a choice. `source` is the label this choice's picks are
   * recorded under, so holdings from anywhere else can be told apart.
   */
  for(choice: ChoiceGrant, path: string, source: string): ChoiceOption[] {
    const holdings = HOLDINGS[choice.choose as keyof typeof HOLDINGS] as
      readonly Holding[] | undefined;
    const options = this.candidates(choice, path, source);
    if (choice.choose === "spell")
      return options.filter((o) => !this.spellHeldElsewhere(o.value, path));
    if (!holdings) return options;
    return options.filter(
      (o) => !holdings.some((field) => this.heldElsewhere(field, o.value, source)),
    );
  }

  /**
   * Held through something other than this choice: a fixed grant anywhere
   * (seen in the last pass), or anything applied earlier in this pass. Picks
   * made by later choices don't count, so of two clashing picks the earlier
   * one stands and the later one is reported.
   */
  private heldElsewhere(field: Holding, key: string, source: string) {
    const elsewhere = (s: string) => !s.startsWith(source);
    const fixed = this.ctx.view[field][key];
    const fixedElsewhere =
      fixed?.sources.some((s) => elsewhere(s) && !fixed.pickedBy.includes(s)) ?? false;
    const earlier = this.ctx.current[field][key]?.sources.some(elsewhere) ?? false;
    return fixedElsewhere || earlier;
  }

  /**
   * Known through a fixed grant (seen in the last pass) or a pick made
   * earlier in this pass by another choice. Same earlier-wins rule as
   * heldElsewhere, but by choice path: a class's cantrip choices at levels
   * 1 and 4 share a source.
   */
  private spellHeldElsewhere(key: string, path: string) {
    const fixed = this.ctx.view.spells.some((s) => s.key === key && !s.pickedBy);
    const earlier = this.ctx.current.spells.some(
      (s) => s.key === key && s.pickedBy !== undefined && s.pickedBy !== path,
    );
    return fixed || earlier;
  }

  private candidates(
    choice: ChoiceGrant,
    path: string,
    source: string,
  ): ChoiceOption[] {
    if (choice.options) return this.optionOptions(choice, path, source);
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
    if ("languages" in from)
      return this.lookups(
        "language",
        from.languages === "any" ? undefined : from.languages.category,
      );
    if ("weapons" in from) return this.weaponOptions(from.weapons.tags);
    if ("abilities" in from)
      return from.abilities.map((a) => ({ value: a, label: capitalize(a) }));
    if ("feats" in from) return this.featOptions(from.feats.category, path);
    if ("picked" in from) return this.preparableOptions(choice, path, from.picked);
    if ("knownSpells" in from) return this.knownSpellOptions(from.knownSpells);
    return this.spellOptions(from.spells);
  }

  /**
   * Named options, minus those whose prerequisites aren't met and those
   * another choice in the same group already took (unless repeatable).
   */
  private optionOptions(
    choice: ChoiceGrant,
    path: string,
    source: string,
  ): ChoiceOption[] {
    const inGroup = (picks: BuiltCharacter["optionPicks"]) =>
      picks.filter((p) => choice.group !== undefined && p.group === choice.group);
    // Same rule as heldElsewhere: only earlier picks in this pass block an option.
    const takenElsewhere = new Set(
      inGroup(this.ctx.current.optionPicks)
        .filter((p) => p.path !== path)
        .map((p) => p.key),
    );
    const picked = new Set(
      [
        ...inGroup(this.ctx.view.optionPicks),
        ...inGroup(this.ctx.current.optionPicks),
      ].map((p) => p.key),
    );
    return (choice.options ?? [])
      .filter((o) => o.repeatable === true || !takenElsewhere.has(o.key))
      .filter((o) => (o.prerequisite?.level ?? 0) <= this.ctx.level)
      .filter((o) => (o.prerequisite?.options ?? []).every((k) => picked.has(k)))
      .filter((o) => {
        const save = o.prerequisite?.withoutSave;
        return save === undefined || !this.heldElsewhere("saves", save, source);
      })
      .map((o) => ({ value: o.key, label: o.name, hint: o.summary }));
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
      .map((w) => ({
        value: w.key,
        label: w.name,
        hint: w.mastery ? `Mastery: ${capitalize(w.mastery)}` : undefined,
      }));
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
    // As with skills: fixed feats anywhere, or feats picked earlier in this pass.
    const takenElsewhere = new Set(
      [...this.ctx.view.feats.filter((f) => !f.picked), ...this.ctx.current.feats]
        .filter((f) => f.via !== path)
        .map((f) => f.key),
    );
    return this.ctx.ruleset
      .all("feat")
      .filter((f) => categories.includes(f.category))
      .filter((f) => f.repeatable || !takenElsewhere.has(f.key))
      .filter((f) => this.meetsPrerequisite(f))
      .map((f) => ({ value: f.key, label: f.name, hint: f.summary }));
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
    return this.ctx.ruleset.all("spell").filter(matches).map(spellOption);
  }

  /** Spells the character has from grants under a path, filtered (Agonizing Blast). */
  private knownSpellOptions(f: {
    under: string;
    level?: number;
    damage?: boolean;
    attackRoll?: boolean;
  }): ChoiceOption[] {
    const under = (via: string) =>
      via === f.under || [":", "/"].some((sep) => via.startsWith(`${f.under}${sep}`));
    const keys = new Set(
      this.ctx.view.spells.filter((s) => under(s.via)).map((s) => s.key),
    );
    return [...keys]
      .map((k) => this.ctx.ruleset.get("spell", k))
      .filter((s): s is SpellContent => s !== undefined)
      .filter((s) => f.level === undefined || s.level === f.level)
      .filter((s) => !f.damage || s.damage !== undefined)
      .filter((s) => !f.attackRoll || typeof s.damage?.delivery === "string")
      .map(spellOption);
  }

  /**
   * Spells this source's `<prefix>-*` choices picked (a Wizard's spellbook),
   * minus any another choice like this one already prepared earlier.
   */
  private preparableOptions(
    choice: ChoiceGrant,
    path: string,
    prefix: string,
  ): ChoiceOption[] {
    const base = path.slice(0, path.lastIndexOf("/") + 1);
    const pickedBy = (p: string) => (s: BuiltCharacter["spells"][number]) =>
      s.pickedBy?.startsWith(p) === true;
    const all = [...this.ctx.view.spells, ...this.ctx.current.spells];
    const ownPrefix = `${base}${choice.id.replace(/-\d+$/, "")}-`;
    const taken = new Set(
      this.ctx.current.spells
        .filter((s) => pickedBy(ownPrefix)(s) && s.pickedBy !== path)
        .map((s) => s.key),
    );
    const keys = new Set(all.filter(pickedBy(`${base}${prefix}-`)).map((s) => s.key));
    return [...keys]
      .filter((k) => !taken.has(k))
      .map((k) => this.ctx.ruleset.get("spell", k))
      .filter((s): s is SpellContent => s !== undefined)
      .map(spellOption);
  }
}

function spellOption(s: SpellContent): ChoiceOption {
  const level = s.level === 0 ? "Cantrip" : `Level ${String(s.level)}`;
  return {
    value: s.key,
    label: s.name,
    hint: `${level} ${s.school}${s.ritual ? " · Ritual" : ""}`,
    spell: {
      level: s.level,
      school: s.school,
      castingTime: s.castingTime,
      range: s.range,
      concentration: s.concentration,
      ritual: s.ritual,
      damage: s.damage && `${s.damage.dice} ${s.damage.type}`,
      summary: s.summary,
    },
  };
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
