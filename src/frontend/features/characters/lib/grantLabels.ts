import type { RulesetIndex } from "@/lib/ruleset/engine";
import type { ContentKind } from "@/lib/ruleset/schema";

/** Display names for the keys a build holds, as the sheet shows and stores them. */

const ARMOR_LABELS: Record<string, string> = {
  light: "Light Armor",
  medium: "Medium Armor",
  heavy: "Heavy Armor",
  shield: "Shields",
};
const WEAPON_CATEGORY_LABELS: Record<string, string> = {
  simple: "Simple Weapons",
  martial: "Martial Weapons",
};

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function nameOf(ruleset: RulesetIndex, kind: ContentKind, key: string): string {
  return ruleset.get(kind, key)?.name ?? key;
}

export const armorLabel = (key: string) => ARMOR_LABELS[key] ?? capitalize(key);

export const weaponLabel = (ruleset: RulesetIndex, key: string) =>
  WEAPON_CATEGORY_LABELS[key] ?? nameOf(ruleset, "weapon", key);

/** What the Proficiencies pickers suggest, worded as the creator stores it. */
export function proficiencyOptions(ruleset: RulesetIndex) {
  const names = (kind: "language" | "tool" | "weapon") =>
    ruleset
      .all(kind)
      .map((c) => c.name)
      .sort((a, b) => a.localeCompare(b));
  return {
    armor: Object.values(ARMOR_LABELS),
    weapons: [...Object.values(WEAPON_CATEGORY_LABELS), ...names("weapon")],
    tools: names("tool"),
    languages: names("language"),
  };
}

export type ProficiencyOptions = ReturnType<typeof proficiencyOptions>;
