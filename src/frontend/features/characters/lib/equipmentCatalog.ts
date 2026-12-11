import type { RulesetIndex } from "@/lib/ruleset/engine";
import type { ArmorContent, GearContent, WeaponContent } from "@/lib/ruleset/schema";

/**
 * The 2024 SRD's weapons, armor and gear as one searchable list (decision
 * 0012), for the inventory and attack pickers and for starting equipment.
 */

export interface EquipmentEntry {
  kind: "weapon" | "armor" | "gear";
  key: string;
  name: string;
  /** One line of the stats that matter at the table. */
  summary: string;
  /** Pounds; null when the SRD lists none. */
  weight: number | null;
  cost: string;
}

const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75 };

/** "1½ lb." → 1.5; "—" → null. */
export function parseWeight(text: string): number | null {
  const m = /^(\d*)([½¼¾]?)\s*lb/.exec(text.trim());
  if (!m || (!m[1] && !m[2])) return null;
  return Number(m[1] || 0) + (FRACTIONS[m[2]] ?? 0);
}

function weaponSummary(w: WeaponContent) {
  const parts = [`${w.damage.dice} ${w.damage.type}`];
  if (w.properties.length) parts.push(w.properties.join(", "));
  if (w.mastery) parts.push(w.mastery);
  return parts.join(" · ");
}

function armorSummary(a: ArmorContent) {
  if (a.category === "shield") return `+${String(a.baseAc)} AC`;
  let ac = `AC ${String(a.baseAc)}`;
  if (a.addDex) ac += a.maxDex === null ? " + Dex" : ` + Dex (max ${String(a.maxDex)})`;
  const parts = [ac];
  if (a.strength) parts.push(`Str ${String(a.strength)}`);
  if (a.stealthDisadvantage) parts.push("Stealth disadvantage");
  return parts.join(" · ");
}

const gearSummary = (g: GearContent) =>
  g.contents ? `Contains ${g.contents.join(", ")}` : g.summary;

export function equipmentCatalog(ruleset: RulesetIndex): EquipmentEntry[] {
  const entry = (
    kind: EquipmentEntry["kind"],
    item: { key: string; name: string; cost: string },
    summary: string,
    weight: string | null,
  ): EquipmentEntry => ({
    kind,
    key: item.key,
    name: item.name,
    summary,
    weight: weight === null ? null : parseWeight(weight),
    cost: item.cost,
  });
  return [
    ...ruleset.all("weapon").map((w) => entry("weapon", w, weaponSummary(w), w.weight)),
    ...ruleset.all("armor").map((a) => entry("armor", a, armorSummary(a), a.weight)),
    ...ruleset.all("gear").map((g) => entry("gear", g, gearSummary(g), g.weight)),
  ];
}

const norm = (s: string) => s.trim().toLowerCase();

export function findEquipment(catalog: readonly EquipmentEntry[], name: string) {
  const n = norm(name);
  return catalog.find((e) => norm(e.name) === n);
}

/** Names containing the query, those starting with it first; at most `limit`. */
export function searchEquipment(
  catalog: readonly EquipmentEntry[],
  query: string,
  limit = 12,
): EquipmentEntry[] {
  const q = norm(query);
  if (!q) return [];
  const hits = catalog.filter((e) => norm(e.name).includes(q));
  const starts = (e: EquipmentEntry) => (norm(e.name).startsWith(q) ? 0 : 1);
  return hits
    .sort((a, b) => starts(a) - starts(b) || a.name.localeCompare(b.name))
    .slice(0, limit);
}
