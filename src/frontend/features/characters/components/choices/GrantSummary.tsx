import type { BuiltCharacter, Granted, RulesetIndex } from "@/lib/ruleset/engine";
import { armorLabel, capitalize, nameOf, weaponLabel } from "../../lib/grantLabels";

/**
 * What the build gives, each item with where it came from (R4). Plain lists,
 * not tooltips, so the sources read the same on a phone.
 */

interface Item {
  label: string;
  sources: string[];
  note?: string;
}

/** "Class: Rogue (Skills)" reads better as "Rogue (Skills)" under a heading. */
const shortSource = (s: string) =>
  s.replace(/^(Class|Subclass|Species|Background|Feat): /, "");

const OWNER_KINDS = ["species", "background", "class", "subclass"] as const;
const isOwnerKind = (k: string): k is (typeof OWNER_KINDS)[number] =>
  (OWNER_KINDS as readonly string[]).includes(k);

/** A feat's `via` is a path such as "background:criminal" or "class:fighter/asi-4". */
function featOwner(ruleset: RulesetIndex, via: string): string {
  const [kind, rest = ""] = via.split(":");
  return isOwnerKind(kind) ? nameOf(ruleset, kind, rest.split("/")[0]) : via;
}

function fromRecord(
  record: Record<string, Granted | undefined>,
  label: (key: string) => string,
): Item[] {
  return Object.entries(record).flatMap(([key, g]) =>
    g ? [{ label: label(key), sources: g.sources }] : [],
  );
}

function sections(built: BuiltCharacter, ruleset: RulesetIndex): [string, Item[]][] {
  const name = (kind: Parameters<typeof nameOf>[1]) => (key: string) =>
    nameOf(ruleset, kind, key);
  const skills = Object.entries(built.skills).flatMap(([key, g]) =>
    g
      ? [
          {
            label: nameOf(ruleset, "skill", key),
            sources: g.sources,
            note: g.expertise ? "Expertise" : undefined,
          },
        ]
      : [],
  );
  const abilities = Object.entries(built.abilityBonuses)
    .filter(([, v]) => v)
    .map(([a, v]) => ({ label: `${capitalize(a)} +${String(v)}`, sources: [] }));
  const movement = [
    { label: `Speed ${String(built.speed)} ft`, sources: [] },
    ...Object.entries(built.speeds).map(([mode, ft]) => ({
      label: `${capitalize(mode)} ${String(ft)} ft`,
      sources: [],
    })),
    ...Object.entries(built.senses).map(([sense, ft]) => ({
      label: `${capitalize(sense)} ${String(ft)} ft`,
      sources: [],
    })),
  ];
  return [
    ["Ability increases", abilities],
    ["Skills", skills],
    ["Saving throws", fromRecord(built.saves, capitalize)],
    ["Tools", fromRecord(built.tools, name("tool"))],
    ["Languages", fromRecord(built.languages, name("language"))],
    ["Armor", fromRecord(built.armor, armorLabel)],
    ["Weapons", fromRecord(built.weapons, (k) => weaponLabel(ruleset, k))],
    [
      "Weapon mastery",
      Object.keys(built.weaponMasteries).map((k) => ({
        label: nameOf(ruleset, "weapon", k),
        sources: [],
        note: capitalize(built.weaponMasteries[k]),
      })),
    ],
    [
      "Feats",
      built.feats.map((f) => ({ label: f.name, sources: [featOwner(ruleset, f.via)] })),
    ],
    [
      "Spells",
      built.spells.map((s) => ({
        label: nameOf(ruleset, "spell", s.key),
        sources: [s.source],
      })),
    ],
    ["Resistances", fromRecord(built.resistances, capitalize)],
    ["Movement and senses", movement],
  ];
}

export function GrantSummary({
  built,
  ruleset,
}: {
  built: BuiltCharacter;
  ruleset: RulesetIndex;
}) {
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {sections(built, ruleset)
        .filter(([, items]) => items.length > 0)
        .map(([title, items]) => (
          <div key={title} className="min-w-0">
            <dt className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {title}
            </dt>
            <dd>
              <ul className="space-y-1">
                {items.map((item, i) => (
                  <li
                    key={`${item.label}-${String(i)}`}
                    className="text-sm leading-snug"
                  >
                    <span className="font-medium">{item.label}</span>
                    {item.note && (
                      <span className="ml-1 text-xs text-primary">{item.note}</span>
                    )}
                    {item.sources.length > 0 && (
                      <span className="block text-xs text-muted-foreground">
                        {[...new Set(item.sources.map(shortSource))].join(" · ")}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
    </dl>
  );
}
