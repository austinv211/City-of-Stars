import type { ChoiceState, RulesetIndex } from "@/lib/ruleset/engine";

/** The subclass offered as a one-pick choice, so it looks like every other pick. */
export function subclassChoice(
  ruleset: RulesetIndex,
  classKey: string,
  picked: string | null,
): ChoiceState {
  const cls = ruleset.get("class", classKey);
  const options = ruleset
    .all("subclass")
    .filter((s) => s.class === classKey)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((s) => ({ value: s.key, label: s.name, hint: s.summary }));
  return {
    path: "subclass",
    label: "Subclass",
    source: `Class: ${cls?.name ?? classKey}`,
    choose: "option",
    count: 1,
    remaining: picked ? 0 : 1,
    picked: picked ? [picked] : [],
    options,
  };
}
