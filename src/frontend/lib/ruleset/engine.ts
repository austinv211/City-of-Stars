import type { Ability, ChoiceGrant, FixedGrant, Grant } from "./schema";
import {
  emptyCharacter,
  type BuiltCharacter,
  type Decisions,
  type Granted,
  type RulesetIndex,
  type Selection,
} from "./types";
import { ChoiceOptions } from "./options";

export * from "./types";

/**
 * The rules engine (decision 0003): given what a character picked, work out
 * everything they have and every choice they still owe. Pure — no I/O — so
 * creation, level-up and the sheet's "Choices to make" all share it, and
 * every rule is unit-testable.
 */

// ── Entry point ─────────────────────────────────────────────────────────────

/**
 * Some choices' options depend on the result (expertise needs proficiencies,
 * a feat can't be taken twice), so build repeatedly, offering options from the
 * previous pass, until nothing changes. Real content settles in 2–3 passes.
 */
export function buildCharacter(
  ruleset: RulesetIndex,
  selection: Selection,
  decisions: Decisions,
): BuiltCharacter {
  let view = emptyCharacter();
  let seen = fingerprint(view);
  for (let pass = 0; pass < 6; pass++) {
    const next = new Builder(ruleset, selection, decisions, view).build();
    const now = fingerprint(next);
    if (now === seen) return next;
    view = next;
    seen = now;
  }
  return view;
}

/** Choices derive from the grants, so stable grants mean a settled build;
 *  skipping the option lists keeps this cheap for big spell lists. */
function fingerprint(built: BuiltCharacter): string {
  const { choices: _choices, pending: _pending, ...grants } = built;
  return JSON.stringify(grants);
}

// ── Builder ─────────────────────────────────────────────────────────────────

class Builder {
  private readonly out = emptyCharacter();

  constructor(
    private readonly ruleset: RulesetIndex,
    private readonly selection: Selection,
    private readonly decisions: Decisions,
    /** The previous pass, used to work out which options are legal. */
    private readonly view: BuiltCharacter,
  ) {}

  build(): BuiltCharacter {
    const { ruleset, selection } = this;
    const species = ruleset.get("species", selection.species);
    const background = ruleset.get("background", selection.background);
    const cls = ruleset.get("class", selection.class);
    const subclass = selection.subclass
      ? ruleset.get("subclass", selection.subclass)
      : undefined;

    if (!species) this.error(`Unknown species "${selection.species}"`);
    if (!background) this.error(`Unknown background "${selection.background}"`);
    if (!cls) this.error(`Unknown class "${selection.class}"`);

    for (const rules of ruleset.all("rules"))
      this.walk(rules.grants, `rules:${rules.key}`, rules.name);
    if (species) {
      this.addSpeed("walk", species.speed);
      this.walk(species.grants, `species:${species.key}`, `Species: ${species.name}`);
    }
    if (background) {
      this.checkBackgroundAbilities(background.abilityOptions);
      this.walk(
        background.grants,
        `background:${background.key}`,
        `Background: ${background.name}`,
      );
    }
    if (cls) {
      this.out.hitDie = cls.hitDie;
      this.walk(cls.grants, `class:${cls.key}`, `Class: ${cls.name}`);
    }
    if (subclass)
      this.walk(
        subclass.grants,
        `subclass:${subclass.key}`,
        `Subclass: ${subclass.name}`,
      );
    return this.out;
  }

  private error(message: string) {
    this.out.errors.push(message);
  }

  private checkBackgroundAbilities(allowed: readonly Ability[]) {
    const entries = Object.entries(this.selection.backgroundAbilities).filter(
      ([, v]) => v !== 0,
    );
    const shape = entries
      .map(([, v]) => v)
      .sort()
      .join(",");
    const outside = entries.filter(([a]) => !allowed.includes(a as Ability));
    if (outside.length > 0 || (shape !== "1,2" && shape !== "1,1,1")) {
      this.error(
        "Background ability increases must be +2/+1 or +1/+1/+1 among the background's abilities",
      );
      return;
    }
    for (const [ability, value] of entries) this.addAbility(ability as Ability, value);
  }

  private walk(grants: readonly Grant[], path: string, source: string) {
    for (const grant of grants) {
      if ((grant.level ?? 1) > this.selection.level) continue;
      if (grant.type === "choice") this.choose(grant, path, source);
      else this.apply(grant, source, path);
    }
  }

  // ── Fixed grants ──────────────────────────────────────────────────────────

  private apply(grant: FixedGrant, source: string, path: string) {
    const listField = LIST_FIELDS[grant.type as keyof typeof LIST_FIELDS] as
      ListField | undefined;
    if (listField) {
      addTo(this.out[listField], grant.value, source);
      return;
    }
    this.fixedHandlers[
      grant.type as Exclude<FixedGrant["type"], keyof typeof LIST_FIELDS>
    ](grant, source, path);
  }

  /** Fixed grants that aren't a plain "add to a list" (see LIST_FIELDS). */
  private readonly fixedHandlers: Record<
    Exclude<FixedGrant["type"], keyof typeof LIST_FIELDS>,
    (grant: FixedGrant, source: string, path: string) => void
  > = {
    skill: (g, source) => this.addSkill(g.value, source),
    expertise: (g, _s, path) => this.addExpertise(g.value, path),
    feat: (g, _s, path) => this.addFeat(g.value, path, false),
    spell: (g, source) => this.addSpell(g.value, source, g.alwaysPrepared),
    feature: (g, source) =>
      this.out.features.push({
        name: g.value,
        summary: g.summary ?? null,
        source,
        level: g.level ?? 1,
      }),
    speed: (g) => this.addSpeed(g.value, g.amount ?? 0),
    sense: (g) =>
      (this.out.senses[g.value] = Math.max(
        this.out.senses[g.value] ?? 0,
        g.amount ?? 0,
      )),
    size: () => undefined,
    equipment: (g, source) =>
      this.out.equipment.push({ value: g.value, amount: g.amount ?? 1, source }),
    resource: (g, source) =>
      this.out.resources.push({ name: g.value, max: g.amount ?? 1, source }),
    "weapon-mastery": (g) => this.addMastery(g.value),
    ability: (g) => this.addAbility(g.value as Ability, g.amount ?? 1),
    "hp-per-level": (g) => (this.out.hpPerLevel += g.amount ?? 0),
    "hp-bonus": (g) => (this.out.hpBonus += g.amount ?? 0),
  };

  private addSkill(key: string, source: string, picked = false) {
    const skill = this.out.skills[key] ?? {
      sources: [],
      pickedBy: [],
      expertise: false,
      expertiseVia: [],
    };
    skill.sources.push(source);
    if (picked) skill.pickedBy.push(source);
    this.out.skills[key] = skill;
  }

  private addExpertise(key: string, via: string) {
    const skill = this.out.skills[key];
    if (!skill) return this.error(`Expertise in ${key} needs proficiency first`);
    skill.expertise = true;
    skill.expertiseVia.push(via);
  }

  private addAbility(ability: Ability, amount: number) {
    this.out.abilityBonuses[ability] = (this.out.abilityBonuses[ability] ?? 0) + amount;
  }

  private addMastery(weaponKey: string) {
    const weapon = this.ruleset.get("weapon", weaponKey);
    if (weapon?.mastery) this.out.weaponMasteries[weaponKey] = weapon.mastery;
  }

  /** A feat's own grants and choices hang off `<via>:<feat key>`. */
  private addFeat(key: string, via: string, picked: boolean) {
    const feat = this.ruleset.get("feat", key);
    if (!feat) return this.error(`Unknown feat "${key}"`);
    this.out.feats.push({
      key,
      name: feat.name,
      source: `Feat: ${feat.name}`,
      via,
      picked,
    });
    this.walk(feat.grants, `${via}:${key}`, `Feat: ${feat.name}`);
  }

  // ── Choices ───────────────────────────────────────────────────────────────

  private choose(choice: ChoiceGrant, parentPath: string, parentSource: string) {
    const path = `${parentPath}/${choice.id}`;
    const source = `${parentSource} (${choice.label})`;
    const context = {
      ruleset: this.ruleset,
      view: this.view,
      current: this.out,
      level: this.selection.level,
      baseScores: this.selection.baseScores,
    };
    const legalOptions = new ChoiceOptions(context).for(choice, path, source);
    const legal = new Set(legalOptions.map((o) => o.value));
    const picked: string[] = [];

    for (const value of this.decisions[path] ?? []) {
      const repeat = picked.includes(value) && choice.choose !== "ability";
      if (!legal.has(value) || repeat || picked.length >= choice.count) {
        this.error(`"${value}" isn't a legal pick for ${choice.label}`);
        continue;
      }
      picked.push(value);
      this.applyPick(choice, value, path, source);
    }

    // Offer less than is legal: also leave out what later choices hold, so
    // the picker never invites a clash.
    const offered = new ChoiceOptions({ ...context, current: this.view })
      .for(choice, path, source)
      .filter((o) => legal.has(o.value) && !picked.includes(o.value));
    const pending = {
      path,
      label: choice.label,
      source: parentSource,
      choose: choice.choose,
      count: choice.count,
      remaining: choice.count - picked.length,
      options: offered,
    };
    // Content order, so options don't jump around as they're picked.
    const shown = new Set([...picked, ...offered.map((o) => o.value)]);
    this.out.choices.push({
      ...pending,
      picked,
      options: legalOptions.filter((o) => shown.has(o.value)),
    });
    if (pending.remaining > 0) this.out.pending.push(pending);
  }

  private walkSpeed = { base: 0, bonus: 0 };

  /** The highest walking speed set wins; bonuses stack on top of it. */
  private addSpeed(mode: string, feet: number) {
    if (mode === "walk") this.walkSpeed.base = Math.max(this.walkSpeed.base, feet);
    else if (mode === "walk-bonus") this.walkSpeed.bonus += feet;
    else this.out.speeds[mode] = Math.max(this.out.speeds[mode] ?? 0, feet);
    this.out.speed = this.walkSpeed.base + this.walkSpeed.bonus;
  }

  private skillOrExpertise(skill: string, path: string, source: string) {
    const proficientElsewhere = this.view.skills[skill]?.sources.some(
      (s) => s !== source,
    );
    if (proficientElsewhere) this.addExpertise(skill, path);
    else this.addSkill(skill, source, true);
  }

  /** Choice type → how one picked value lands on the character. */
  private readonly pickHandlers: Record<
    ChoiceGrant["choose"],
    (value: string, path: string, source: string, choice: ChoiceGrant) => void
  > = {
    skill: (v, _p, source) => this.addSkill(v, source, true),
    expertise: (v, path) => this.addExpertise(v, path),
    tool: (v, _p, source) => addTo(this.out.tools, v, source, true),
    language: (v, _p, source) => addTo(this.out.languages, v, source, true),
    "skill-or-tool": (v, _p, source) => {
      if (this.ruleset.get("skill", v)) this.addSkill(v, source, true);
      else addTo(this.out.tools, v, source, true);
    },
    "skill-or-expertise": (v, path, source) => this.skillOrExpertise(v, path, source),
    feat: (v, path) => this.addFeat(v, path, true),
    spell: (v, path, source, choice) => this.addSpell(v, source, choice.prepared, path),
    "prepared-spell": (v, path, source) => this.addSpell(v, source, true, path),
    "weapon-mastery": (v) => this.addMastery(v),
    ability: (v) => this.addAbility(v as Ability, 1),
    option: (v, path, source, choice) => this.applyOption(choice, v, path, source),
  };

  private addSpell(key: string, source: string, prepared?: boolean, pickedBy?: string) {
    this.out.spells.push({ key, source, alwaysPrepared: prepared ?? true, pickedBy });
  }

  private applyPick(choice: ChoiceGrant, value: string, path: string, source: string) {
    this.pickHandlers[choice.choose](value, path, source, choice);
  }

  private applyOption(
    choice: ChoiceGrant,
    value: string,
    path: string,
    source: string,
  ) {
    const option = choice.options?.find((o) => o.key === value);
    if (choice.group)
      this.out.optionPicks.push({ group: choice.group, key: value, path });
    if (option)
      this.walk(option.grants, `${path}:${value}`, `${source}: ${option.name}`);
  }
}

/** Fixed grant types that just add to a list on the character. */
const LIST_FIELDS = {
  save: "saves",
  tool: "tools",
  armor: "armor",
  weapon: "weapons",
  language: "languages",
  resistance: "resistances",
} as const;
type ListField = (typeof LIST_FIELDS)[keyof typeof LIST_FIELDS];

function addTo(
  record: Record<string, Granted>,
  key: string,
  source: string,
  picked = false,
) {
  const granted = (record[key] ??= { sources: [], pickedBy: [] });
  granted.sources.push(source);
  if (picked) granted.pickedBy.push(source);
}
