import { useId, useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { Input } from "@/core/components/ui/input";
import { cn } from "@/lib/utils";
import type { ChoiceOption, ChoiceState } from "@/lib/ruleset/engine";
import type { Ability } from "@/lib/ruleset/schema";
import { nextPicks, plainText } from "./picks";
import { SpellPicker } from "./SpellPicker";

/**
 * One choice from the build: pick `count` of its options (R2). Made choices
 * fold to a one-line summary with a Change button, so the list stays short
 * and open choices stand out (R4).
 */

/** Long lists (spells, feats, languages) get a filter box. */
const SEARCH_THRESHOLD = 10;

interface Props {
  choice: ChoiceState;
  onChange: (values: string[]) => void;
  disabled?: boolean;
  /** Current final scores, for ability increases: shown, and capped at 20. */
  abilityTotals?: Partial<Record<Ability, number>>;
}

const SCORE_CAP = 20;
const SPELL_CHOICES = new Set<ChoiceState["choose"]>(["spell", "prepared-spell"]);

/** "+2 to one or +1 to two": each ability can be picked more than once. */
function AbilitySteppers({
  choice,
  onChange,
  disabled,
  totals,
}: {
  choice: ChoiceState;
  onChange: (values: string[]) => void;
  disabled?: boolean;
  totals: Partial<Record<Ability, number>>;
}) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-2">
      {choice.options.map((o) => {
        const times = choice.picked.filter((v) => v === o.value).length;
        const total = totals[o.value as Ability] ?? 0;
        const removeOne = () => {
          const i = choice.picked.lastIndexOf(o.value);
          onChange(choice.picked.filter((_, j) => j !== i));
        };
        return (
          <div
            key={o.value}
            className={cn(
              "flex min-h-11 items-center justify-between gap-2 rounded-md border px-3 py-1",
              times > 0 ? "border-primary bg-primary/10" : "border-border bg-card",
            )}
          >
            <span className="text-sm">
              <span className="font-medium">{o.label}</span>{" "}
              <span className="text-muted-foreground">
                {total}
                {times > 0 && ` (+${String(times)})`}
              </span>
            </span>
            <span className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="size-11"
                aria-label={`Decrease ${o.label}`}
                disabled={disabled === true || times === 0}
                onClick={removeOne}
              >
                −
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-11"
                aria-label={`Increase ${o.label}`}
                disabled={
                  disabled === true || choice.remaining === 0 || total >= SCORE_CAP
                }
                onClick={() => onChange([...choice.picked, o.value])}
              >
                +
              </Button>
            </span>
          </div>
        );
      })}
    </div>
  );
}

function statusText(choice: Pick<ChoiceState, "remaining" | "count">): string {
  if (choice.remaining === 0) return "Done";
  if (choice.remaining === choice.count) return `Choose ${String(choice.count)}`;
  return `${String(choice.remaining)} more`;
}

function OptionButton({
  option,
  selected,
  full,
  single,
  onToggle,
  disabled,
}: {
  option: ChoiceOption;
  selected: boolean;
  full: boolean;
  single: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  const blocked = disabled === true || (full && !selected && !single);
  return (
    <button
      type="button"
      role={single ? "radio" : "checkbox"}
      aria-checked={selected}
      data-option
      disabled={blocked}
      onClick={onToggle}
      className={cn(
        "flex min-h-11 w-full items-start gap-2 rounded-md border px-3 py-2 text-left text-sm transition-colors",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/50",
        selected
          ? "border-primary bg-primary/10"
          : "border-border bg-card hover:border-primary/50",
        blocked && "cursor-not-allowed opacity-40",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex size-4 shrink-0 items-center justify-center border",
          single ? "rounded-full" : "rounded-sm",
          selected
            ? "border-primary bg-primary text-primary-foreground"
            : "border-muted-foreground/50",
        )}
      >
        {selected && <Check className="size-3" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{option.label}</span>
        {option.hint && (
          <span className="line-clamp-2 text-xs text-muted-foreground">
            {plainText(option.hint)}
          </span>
        )}
      </span>
    </button>
  );
}

/** The selectable options, with a filter box for long lists. */
function OptionGrid({
  choice,
  onChange,
  disabled,
  labelledBy,
}: {
  choice: ChoiceState;
  onChange: (values: string[]) => void;
  disabled?: boolean;
  labelledBy: string;
}) {
  const [query, setQuery] = useState("");
  const single = choice.count === 1;
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return choice.options;
    return choice.options.filter(
      (o) => choice.picked.includes(o.value) || o.label.toLowerCase().includes(q),
    );
  }, [choice.options, choice.picked, query]);

  if (choice.options.length === 0) {
    return (
      <p className="text-sm italic text-muted-foreground">
        Nothing left to pick here: every option is already yours from somewhere else.
      </p>
    );
  }
  return (
    <>
      {choice.options.length > SEARCH_THRESHOLD && (
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder={`Search ${String(choice.options.length)} options`}
            aria-label={`Search ${choice.label}`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      )}
      <div
        role={single ? "radiogroup" : "group"}
        aria-labelledby={labelledBy}
        className="grid gap-1.5 sm:grid-cols-2"
      >
        {visible.map((o) => (
          <OptionButton
            key={o.value}
            option={o}
            selected={choice.picked.includes(o.value)}
            full={choice.remaining === 0}
            single={single}
            disabled={disabled}
            onToggle={() => onChange(nextPicks(choice, o.value))}
          />
        ))}
      </div>
    </>
  );
}

function pickedSummary(choice: ChoiceState): string {
  const labelOf = (v: string) => choice.options.find((o) => o.value === v)?.label ?? v;
  return [...new Set(choice.picked)]
    .map((v) => {
      const times = choice.picked.filter((p) => p === v).length;
      return times > 1 ? `${labelOf(v)} ×${String(times)}` : labelOf(v);
    })
    .join(", ");
}

export function ChoicePicker({ choice, onChange, disabled, abilityTotals }: Props) {
  const done = choice.remaining === 0;
  // Open choices always show their options; a finished one collapses to a
  // summary as soon as it's filled, unless the player reopened it (Change).
  const [reopened, setReopened] = useState(false);
  const headingId = useId();
  const steppers = choice.choose === "ability" && choice.count > 1;
  const open = reopened || !done;

  return (
    <section
      aria-labelledby={headingId}
      data-choice={choice.path}
      className={cn(
        "rounded-lg border p-3",
        done ? "border-border" : "border-primary/60 bg-primary/5",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h4 id={headingId} className="min-w-0 text-sm font-semibold">
          {choice.label}
        </h4>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
            done
              ? "bg-muted text-muted-foreground"
              : "bg-primary text-primary-foreground",
          )}
        >
          {statusText(choice)}
        </span>
      </div>

      {open ? (
        <div className="mt-3 space-y-2">
          {steppers ? (
            <AbilitySteppers
              choice={choice}
              onChange={onChange}
              disabled={disabled}
              totals={abilityTotals ?? {}}
            />
          ) : SPELL_CHOICES.has(choice.choose) ? (
            <SpellPicker
              choice={choice}
              onChange={onChange}
              disabled={disabled}
              labelledBy={headingId}
            />
          ) : (
            <OptionGrid
              choice={choice}
              onChange={onChange}
              disabled={disabled}
              labelledBy={headingId}
            />
          )}
          {done && (
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                className="h-11"
                onClick={() => setReopened(false)}
              >
                Done
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="min-w-0 text-sm">{pickedSummary(choice)}</p>
          <Button
            variant="ghost"
            size="sm"
            className="h-11 shrink-0"
            onClick={() => setReopened(true)}
            aria-label={`Change ${choice.label}`}
            disabled={disabled}
          >
            Change
          </Button>
        </div>
      )}
    </section>
  );
}
