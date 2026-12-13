import type { ChoiceState } from "@/lib/ruleset/engine";
import type { SheetChoices } from "../hooks/useSheetChoices";
import { ChoicePicker } from "./choices/ChoicePicker";
import { pickedSummary } from "./choices/picks";

/**
 * A feature's choices (decision 0015): pickers while editing, the picks
 * otherwise (R8).
 */
export function RowChoices({
  choices,
  canEdit,
  sheet,
}: {
  choices: readonly ChoiceState[];
  canEdit: boolean;
  sheet: SheetChoices;
}) {
  if (choices.length === 0) return null;
  if (!canEdit) {
    return (
      <dl className="mt-1.5 space-y-0.5 text-xs">
        {choices.map((c) => (
          <div key={c.path} className="flex flex-wrap gap-x-1.5">
            <dt className="text-muted-foreground">{c.label}:</dt>
            <dd
              className={
                c.picked.length ? "font-medium" : "italic text-muted-foreground"
              }
            >
              {c.picked.length ? pickedSummary(c) : "not chosen yet"}
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <div className="mt-2 space-y-2">
      {choices.map((c) => (
        <ChoicePicker
          key={c.path}
          choice={c}
          onChange={(values) => sheet.onChoice(c.path, values)}
          disabled={sheet.busy}
          abilityTotals={sheet.abilityTotals}
        />
      ))}
    </div>
  );
}
