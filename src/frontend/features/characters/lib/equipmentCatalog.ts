import type { RulesetIndex } from "@/lib/ruleset/engine";
import type {
  ArmorContent,
  GearContent,
  ToolContent,
  WeaponContent,
} from "@/lib/ruleset/schema";

/**
 * The 2024 SRD's weapons, armor, gear and tools as one searchable list (decision
 * 0012), for the inventory and attack pickers and for starting equipment.
 */

export interface EquipmentEntry {
  kind: "weapon" | "armor" | "gear" | "tool";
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

const TOOL_KINDS: Record<string, string> = {
  artisan: "Artisan's tools",
  gaming: "Gaming set",
  musical: "Musical instrument",
  other: "Tool",
};
const toolSummary = (t: ToolContent) => TOOL_KINDS[t.category] ?? "Tool";

const gearSummary = (g: GearContent) =>
  g.contents ? `Contains ${g.contents.join(", ")}` : g.summary;

export function equipmentCatalog(ruleset: RulesetIndex): EquipmentEntry[] {
  const entry = (
    kind: EquipmentEntry["kind"],
    item: { key: string; name: string; cost?: string },
    summary: string,
    weight: string | null | undefined,
  ): EquipmentEntry => ({
    kind,
    key: item.key,
    name: item.name,
    summary,
    weight: weight ? parseWeight(weight) : null,
    cost: item.cost ?? "",
  });
  return [
    ...ruleset.all("weapon").map((w) => entry("weapon", w, weaponSummary(w), w.weight)),
    ...ruleset.all("armor").map((a) => entry("armor", a, armorSummary(a), a.weight)),
    ...ruleset.all("gear").map((g) => entry("gear", g, gearSummary(g), g.weight)),
    ...ruleset.all("tool").map((t) => entry("tool", t, toolSummary(t), t.weight)),
  ];
}

const norm = (s: string) => s.trim().toLowerCase();

export function findEquipment(catalog: readonly EquipmentEntry[], name: string) {
  const n = norm(name);
  return catalog.find((e) => norm(e.name) === n);
}

/** Names containing the query, those starting with it first; at most `limit`. */
export function searchByName<T extends { name: string }>(
  items: readonly T[],
  query: string,
  limit = 12,
): T[] {
  const q = norm(query);
  if (!q) return [];
  const hits = items.filter((e) => norm(e.name).includes(q));
  const starts = (e: T) => (norm(e.name).startsWith(q) ? 0 : 1);
  return hits
    .sort((a, b) => starts(a) - starts(b) || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export const searchEquipment = searchByName<EquipmentEntry>;

/** Class wording the SRD's gear names put the other way round. */
const ALIASES: Record<string, string> = {
  "arcane focus (quarterstaff)": "arcane focus (staff)",
  "druidic focus (quarterstaff)": "druidic focus (wooden staff)",
};

/**
 * The catalog item a starting-equipment name means. Classes and backgrounds
 * word items as you'd say them ("Traveler's Clothes", "Book (prayers)",
 * "Arrow"); the SRD's tables say "Clothes, Traveler's", "Book" and
 * "Arrows (20)". Placeholders such as "Gaming Set (any)" match nothing.
 */
export function matchItem(catalog: readonly EquipmentEntry[], name: string) {
  const n = ALIASES[norm(name)] ?? norm(name);
  const bare = n.replace(/\s*\(.*\)$/, "");
  const words = bare.split(" ");
  const flipped = words.length > 1 ? `${words.slice(1).join(" ")}, ${words[0]}` : bare;
  const byName = (candidate: string) => catalog.find((e) => norm(e.name) === candidate);
  const family = (prefix: string) =>
    catalog.find((e) => norm(e.name).startsWith(`${prefix} (`));
  return (
    byName(n) ?? byName(bare) ?? byName(flipped) ?? family(bare) ?? family(`${bare}s`)
  );
}
