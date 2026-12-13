import type { BuiltCharacter, BuiltEffect } from "@/lib/ruleset/engine";
import type { Ability } from "@/lib/ruleset/schema";

/**
 * The numbers a build's effect grants add to the sheet (decision 0019). One
 * place turns `built.effects` into what each panel needs, so the panels never
 * look for a particular feat or option.
 */

export type Modifiers = Record<Ability, number>;

export interface SheetEffects {
  /** AC added while wearing body armor (Defense). */
  armoredAc: number;
  /** Armor category → raised Dexterity cap (Medium Armor Master). */
  armorDexCap: Record<string, number>;
  initiative: number;
  checks: BuiltEffect[];
  attacks: BuiltEffect[];
  damage: BuiltEffect[];
  /** The best rider per source: Divine Strike's 2d8 replaces its 1d8. */
  riders: BuiltEffect[];
  spellDamage: BuiltEffect[];
  spellRange: BuiltEffect[];
  unarmed: { die: string; dieFree?: string } | null;
  /** Senses the character table has no column for. */
  extraSenses: { label: string; feet: number }[];
  /** Pact of the Blade: what the marked pact weapon gets (decision 0021). */
  pactWeapon: BuiltEffect | null;
  extraAttacks: BuiltEffect[];
}

/** Senses with their own column on the sheet; the rest show from the build. */
const STORED_SENSES = new Set(["darkvision", "blindsight", "tremorsense", "truesight"]);
const SENSE_LABELS: Record<string, string> = {
  "devils-sight": "Devil's Sight",
  telepathy: "Telepathy",
};

const sourceName = (e: BuiltEffect) => e.source.split(": ").pop() ?? e.source;

export function sheetEffects(built: BuiltCharacter): SheetEffects {
  const of = (kind: BuiltEffect["kind"]) =>
    built.effects.filter((e) => e.kind === kind);
  const sum = (list: BuiltEffect[]) => list.reduce((t, e) => t + (e.amount ?? 0), 0);
  const riders = new Map<string, BuiltEffect>();
  for (const e of of("attack-rider")) riders.set(e.source, e);
  const unarmed = of("unarmed-die").reduce<SheetEffects["unarmed"]>(
    (best, e) =>
      e.die && (!best || sides(e.die) > sides(best.die))
        ? { die: e.die, dieFree: e.dieFree }
        : best,
    null,
  );
  return {
    armoredAc: sum(of("ac").filter((e) => e.when === "armored")),
    armorDexCap: Object.fromEntries(
      of("armor-dex-cap").map((e) => [e.armor ?? "", e.amount ?? 0]),
    ),
    initiative: sum(of("initiative")),
    checks: of("check"),
    attacks: of("attack"),
    damage: of("damage"),
    riders: [...riders.values()],
    spellDamage: of("spell-damage"),
    spellRange: of("spell-range"),
    unarmed,
    pactWeapon: of("pact-weapon")[0] ?? null,
    extraAttacks: of("extra-attack"),
    extraSenses: Object.entries(built.senses)
      .filter(([key, feet]) => !STORED_SENSES.has(key) && feet > 0)
      .map(([key, feet]) => ({ label: SENSE_LABELS[key] ?? key, feet }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  };
}

const sides = (die: string) => Number(/d(\d+)/.exec(die)?.[1] ?? 0);

/** What effects add to a check with this skill (Thaumaturge: Wis, min +1). */
export function checkBonus(fx: SheetEffects, skill: string, mods: Modifiers): number {
  return fx.checks
    .filter((e) => e.skills?.includes(skill))
    .reduce(
      (t, e) => t + (e.ability ? Math.max(e.min ?? -Infinity, mods[e.ability]) : 0),
      0,
    );
}

/** `checkBonus` for a skill by its sheet name ("Sleight of Hand"), from final scores. */
export function skillEffectBonus(
  fx: SheetEffects,
  skillName: string,
  final: Record<Ability, number>,
): number {
  if (fx.checks.length === 0) return 0;
  const mods = Object.fromEntries(
    Object.entries(final).map(([a, score]) => [a, Math.floor((score - 10) / 2)]),
  ) as Modifiers;
  return checkBonus(fx, skillName.toLowerCase().replace(/ /g, "-"), mods);
}

/** Tags weapon content doesn't carry but effects ask for. */
function effectiveTags(tags: readonly string[], pact: boolean): Set<string> {
  const out = new Set(tags);
  if (out.has("melee") && !out.has("two-handed")) out.add("one-handed-melee");
  if (pact) out.add("pact");
  return out;
}

export interface WeaponEffects {
  attack: number;
  damage: number;
  /** Shown with the attack: riders and situational bonuses. */
  notes: string[];
}

/**
 * What effects add to one weapon. A thrown-weapon bonus on a melee weapon
 * (a Dagger) only applies when it's thrown, so it's a note there; ranged
 * weapons and every other bonus go into the numbers.
 */
export function weaponEffects(
  fx: SheetEffects,
  tags: readonly string[],
  /** This is the marked pact weapon of a Pact of the Blade Warlock. */
  pact = false,
): WeaponEffects {
  const have = effectiveTags(tags, pact);
  const applies = (e: BuiltEffect) => (e.weapons ?? []).some((t) => have.has(t));
  const thrownOnly = (e: BuiltEffect) =>
    e.weapons?.length === 1 && e.weapons[0] === "thrown" && have.has("melee");
  const notes: string[] = [];
  let damage = 0;
  for (const e of fx.damage.filter(applies)) {
    if (thrownOnly(e))
      notes.push(`+${String(e.amount ?? 0)} damage when thrown (${sourceName(e)})`);
    else damage += e.amount ?? 0;
  }
  if (pact && fx.pactWeapon?.damageType)
    notes.push(
      `Can deal ${fx.pactWeapon.damageType} damage (${sourceName(fx.pactWeapon)})`,
    );
  // A rider limited to some weapons (Lifedrinker: the pact weapon) shows on those only.
  for (const e of fx.riders.filter((r) => !r.weapons || applies(r)))
    notes.push(
      [`+${e.die ?? ""}`, e.damageType, `once per turn (${sourceName(e)})`]
        .filter(Boolean)
        .join(" "),
    );
  for (const e of fx.extraAttacks.filter(applies))
    notes.push(`Attack twice with the Attack action (${sourceName(e)})`);
  return {
    attack: fx.attacks.filter(applies).reduce((t, e) => t + (e.amount ?? 0), 0),
    damage,
    notes,
  };
}

export interface SpellFacts {
  key: string;
  level: number;
  classes: readonly string[];
  damageType: string | null;
}

/** Ability modifiers effects add to a spell's damage (Agonizing Blast, Potent Spellcasting). */
export function spellDamageBonus(
  fx: SheetEffects,
  spell: SpellFacts,
  mods: Modifiers,
): number {
  const matches = (e: BuiltEffect) =>
    (e.spells?.includes(spell.key) ?? false) ||
    (e.classCantrips !== undefined &&
      spell.level === 0 &&
      spell.classes.includes(e.classCantrips)) ||
    (e.damageType !== undefined && e.damageType === spell.damageType?.toLowerCase());
  return fx.spellDamage
    .filter(matches)
    .reduce((t, e) => t + (e.ability ? Math.max(0, mods[e.ability]) : 0), 0);
}

/** Feet effects add to a spell's range (Eldritch Spear). */
export function spellRangeBonus(fx: SheetEffects, spellKey: string): number {
  return fx.spellRange
    .filter((e) => e.spells?.includes(spellKey))
    .reduce((t, e) => t + (e.amount ?? 0), 0);
}
