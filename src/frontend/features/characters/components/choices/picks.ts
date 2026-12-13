import type { ChoiceState } from "@/lib/ruleset/engine";

/** The picks after toggling `value`: radio-like for one, capped at `count`. */
export function nextPicks(choice: ChoiceState, value: string): string[] {
  const { picked, count } = choice;
  if (picked.includes(value)) return picked.filter((v) => v !== value);
  if (count === 1) return [value];
  return picked.length < count ? [...picked, value] : picked;
}

/** Content summaries are Markdown; one-line hints show them as plain text. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|[\s(])_(.+?)_(?=$|[\s.,;:)])/g, "$1$2")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

const ORDINALS = [
  "Cantrip",
  "1st",
  "2nd",
  "3rd",
  "4th",
  "5th",
  "6th",
  "7th",
  "8th",
  "9th",
];

/** "1st", "2nd"… for spell levels; 0 is "Cantrip". */
export function levelName(level: number): string {
  return ORDINALS[level] ?? `Level ${String(level)}`;
}

/** "Defense" or "Strength ×2, Dexterity": what a choice holds, for one line. */
export function pickedSummary(choice: ChoiceState): string {
  const labelOf = (v: string) => choice.options.find((o) => o.value === v)?.label ?? v;
  return [...new Set(choice.picked)]
    .map((v) => {
      const times = choice.picked.filter((p) => p === v).length;
      return times > 1 ? `${labelOf(v)} ×${String(times)}` : labelOf(v);
    })
    .join(", ");
}
