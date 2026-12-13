import type { ChoiceState } from "@/lib/ruleset/engine";
import type { SheetChoices } from "../hooks/useSheetChoices";
import { RowChoices } from "./RowChoices";

/**
 * Picks no feature row on the sheet owns (decision 0015): starting skills
 * and tools, ASIs and feats, spells, and any whose feature row the sheet
 * hasn't got yet.
 */
export function ChoiceGroups({
  groups,
  canEdit,
  sheet,
}: {
  groups: readonly [string, readonly ChoiceState[]][];
  canEdit: boolean;
  sheet: SheetChoices;
}) {
  const shown = groups.filter(([, choices]) => choices.length > 0);
  if (shown.length === 0) return null;
  return (
    <div className="mt-4 space-y-3 border-t pt-3">
      {shown.map(([name, choices]) => (
        <section key={name} aria-label={name}>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {name}
          </h3>
          <RowChoices choices={choices} canEdit={canEdit} sheet={sheet} />
        </section>
      ))}
    </div>
  );
}
