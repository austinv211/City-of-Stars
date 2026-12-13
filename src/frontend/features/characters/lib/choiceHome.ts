import type { BuiltCharacter, ChoiceState } from "@/lib/ruleset/engine";

/**
 * Where a choice shows on the sheet (decision 0015): in the row of the
 * feature that offers it, or in a named group for picks no feature owns.
 */
export type ChoiceHome =
  { kind: "row"; source: string; name: string } | { kind: "group"; group: ChoiceGroup };

export type ChoiceGroup = "Starting picks" | "Feats" | "Spells";

/** Picks no feature owns, by the choice id (numbers stripped). */
const GROUPS: Partial<Record<string, ChoiceGroup>> = {
  skills: "Starting picks",
  tool: "Starting picks",
  tools: "Starting picks",
  equipment: "Starting picks",
  standard: "Starting picks",
  size: "Starting picks",
  asi: "Feats",
  "epic-boon": "Feats",
  cantrips: "Spells",
  spells: "Spells",
  prepare: "Spells",
};

const FEAT = "Feat: ";

/** The choice's own id: "class:fighter/asi-4" → "asi". */
const choiceId = (path: string) =>
  (path.split("/").pop() ?? "").replace(/(-\d+)+$/, "");

/** "Mystic Arcanum (level 6)" names "Mystic Arcanum"; "Eldritch Invocation" names "Eldritch Invocations". */
function names(label: string, feature: string): boolean {
  const a = label.toLowerCase();
  const b = feature.toLowerCase();
  const prefix = (long: string, short: string) =>
    long.startsWith(short) && /^\W|^s?$|^s\W/.test(long.slice(short.length));
  return a === b || prefix(a, b) || prefix(b, a);
}

export function choiceHome(
  choice: Pick<ChoiceState, "path" | "label" | "source" | "feature">,
  features: BuiltCharacter["features"],
): ChoiceHome | null {
  const rows = features.filter((f) => f.source === choice.source);
  const wanted = choice.feature ?? choice.label;
  const row =
    rows.find((f) => f.name === wanted) ??
    (choice.feature ? undefined : rows.find((f) => names(choice.label, f.name)));
  if (row) return { kind: "row", source: row.source, name: row.name };
  // A feat's own picks (Magic Initiate's cantrips) sit in the feat's row,
  // which every feat gets on the sheet.
  if (choice.source.startsWith(FEAT))
    return {
      kind: "row",
      source: choice.source,
      name: choice.source.slice(FEAT.length),
    };
  // An option's own pick ("Class: Cleric (Divine Order): Thaumaturge") sits
  // in the row of the choice that offered the option.
  const parent = /^(.*) \((.+)\): .+$/.exec(choice.source);
  if (parent)
    return choiceHome(
      { ...choice, source: parent[1], label: parent[2], feature: undefined },
      features,
    );
  const group = GROUPS[choiceId(choice.path)];
  return group ? { kind: "group", group } : null;
}
