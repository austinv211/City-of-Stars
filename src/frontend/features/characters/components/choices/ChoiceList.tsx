import { Button } from "@/core/components/ui/button";
import { Progress } from "@/core/components/ui/progress";
import type { ChoiceState } from "@/lib/ruleset/engine";
import type { Ability } from "@/lib/ruleset/schema";
import { ChoicePicker } from "./ChoicePicker";

/**
 * A build's choices grouped by where they come from, with progress and a jump
 * to the next open one (R4). Used by the creator, level-up and the sheet.
 */

interface Props {
  choices: ChoiceState[];
  onChange: (path: string, values: string[]) => void;
  disabled?: boolean;
  abilityTotals?: Partial<Record<Ability, number>>;
  /** Shown when there's nothing to choose at all. */
  emptyText?: string;
}

function groupBySource(choices: ChoiceState[]): [string, ChoiceState[]][] {
  const groups = new Map<string, ChoiceState[]>();
  for (const c of choices) groups.set(c.source, [...(groups.get(c.source) ?? []), c]);
  return [...groups.entries()];
}

function scrollToFirstOpen() {
  const open = document.querySelector("[data-choice-open='true']");
  open?.scrollIntoView({ behavior: "smooth", block: "center" });
  open
    ?.querySelector<HTMLElement>("button:not([disabled]), input")
    ?.focus({ preventScroll: true });
}

export function ChoiceList({
  choices,
  onChange,
  disabled,
  abilityTotals,
  emptyText,
}: Props) {
  if (choices.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {emptyText ?? "Nothing to choose here."}
      </p>
    );
  }
  const made = choices.filter((c) => c.remaining === 0).length;
  const open = choices.length - made;

  return (
    <div className="space-y-4">
      <div className="space-y-2" aria-live="polite">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium">
            {open === 0
              ? "All choices made"
              : `${String(open)} choice${open === 1 ? "" : "s"} left`}
            <span className="ml-1 font-normal text-muted-foreground">
              ({made} of {choices.length} done)
            </span>
          </p>
          {open > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="h-11"
              onClick={scrollToFirstOpen}
            >
              Next open choice
            </Button>
          )}
        </div>
        <Progress value={(made / choices.length) * 100} className="h-1.5" />
      </div>

      {groupBySource(choices).map(([source, group]) => (
        <div key={source} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {source}
          </h3>
          {group.map((c) => (
            <div key={c.path} data-choice-open={c.remaining > 0}>
              <ChoicePicker
                choice={c}
                onChange={(values) => onChange(c.path, values)}
                disabled={disabled}
                abilityTotals={abilityTotals}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
