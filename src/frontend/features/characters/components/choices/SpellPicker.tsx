import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { Input } from "@/core/components/ui/input";
import { cn } from "@/lib/utils";
import type { ChoiceOption, ChoiceState, SpellFacts } from "@/lib/ruleset/engine";
import { levelName, nextPicks } from "./picks";
import { SpellRow } from "./SpellRow";

/**
 * Spell choices (decision 0010): what's picked sits in a tray up top, the
 * list can be narrowed by level and name, and each spell is one line until
 * the player asks for its description.
 */

type SpellOption = ChoiceOption & { spell: SpellFacts };

/** Rows shown before "Show more", so a long spell list starts short. */
const PAGE = 20;
const SEARCH_THRESHOLD = 8;

const isSpell = (o: ChoiceOption): o is SpellOption => o.spell !== undefined;

function PickedTray({
  choice,
  labelOf,
  onRemove,
  disabled,
}: {
  choice: ChoiceState;
  labelOf: (value: string) => string;
  onRemove: (value: string) => void;
  disabled?: boolean;
}) {
  if (choice.picked.length === 0) return null;
  return (
    <ul aria-label="Picked" className="flex flex-wrap gap-1.5">
      {choice.picked.map((value) => (
        <li key={value}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRemove(value)}
            aria-label={`Remove ${labelOf(value)}`}
            className="flex h-11 items-center gap-1.5 rounded-full border border-primary/60 bg-primary/10 pl-3 pr-2 text-sm hover:bg-primary/20 sm:h-8"
          >
            {labelOf(value)}
            <X aria-hidden className="size-3.5 text-muted-foreground" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function LevelFilter({
  levels,
  value,
  onChange,
}: {
  levels: number[];
  value: number | null;
  onChange: (level: number | null) => void;
}) {
  const items: [number | null, string][] = [
    [null, "All"],
    ...levels.map((l): [number, string] => [l, l === 0 ? "Cantrips" : levelName(l)]),
  ];
  return (
    <div
      role="radiogroup"
      aria-label="Spell level"
      className="flex flex-wrap border border-border/60"
    >
      {items.map(([level, label]) => (
        <button
          key={label}
          type="button"
          role="radio"
          aria-checked={value === level}
          onClick={() => onChange(level)}
          className={cn(
            "h-11 min-w-11 px-3 text-xs font-medium transition-colors sm:h-9",
            value === level
              ? "bg-primary/15 text-primary"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function emptyText(choice: ChoiceState): string {
  return choice.choose === "prepared-spell"
    ? "Pick your spellbook spells first; you'll prepare from them here."
    : "Nothing left to pick here: every option is already yours from somewhere else.";
}

export function SpellPicker({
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
  const [level, setLevel] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const spells = useMemo(
    () =>
      choice.options
        .filter(isSpell)
        .sort(
          (a, b) => a.spell.level - b.spell.level || a.label.localeCompare(b.label),
        ),
    [choice.options],
  );
  const levels = useMemo(
    () => [...new Set(spells.map((s) => s.spell.level))].sort((a, b) => a - b),
    [spells],
  );
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return spells.filter(
      (s) =>
        (level === null || s.spell.level === level) &&
        (!q || s.label.toLowerCase().includes(q)),
    );
  }, [spells, level, query]);

  if (spells.length === 0)
    return <p className="text-sm italic text-muted-foreground">{emptyText(choice)}</p>;

  const single = choice.count === 1;
  const full = choice.remaining === 0;
  const labelOf = (v: string) => spells.find((s) => s.value === v)?.label ?? v;
  const shown = showAll ? visible : visible.slice(0, PAGE);

  return (
    <div className="space-y-2">
      {choice.choose === "prepared-spell" && (
        <p className="text-xs text-muted-foreground">
          Choose from your spellbook. You can change prepared spells after a Long Rest.
        </p>
      )}
      <PickedTray
        choice={choice}
        labelOf={labelOf}
        disabled={disabled}
        onRemove={(v) => onChange(choice.picked.filter((p) => p !== v))}
      />
      <div className="flex flex-wrap items-center gap-2">
        {spells.length > SEARCH_THRESHOLD && (
          <div className="relative min-w-40 flex-1">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-8"
              placeholder={`Search ${String(spells.length)} spells`}
              aria-label={`Search ${choice.label}`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        )}
        {levels.length > 1 && (
          <LevelFilter levels={levels} value={level} onChange={setLevel} />
        )}
      </div>
      <ul
        role={single ? "radiogroup" : "group"}
        aria-labelledby={labelledBy}
        className="border border-border bg-card"
      >
        {shown.map((s) => (
          <SpellRow
            key={s.value}
            option={s}
            selected={choice.picked.includes(s.value)}
            single={single}
            blocked={
              disabled === true || (full && !single && !choice.picked.includes(s.value))
            }
            expanded={expanded === s.value}
            onToggle={() => onChange(nextPicks(choice, s.value))}
            onExpand={() => setExpanded(expanded === s.value ? null : s.value)}
          />
        ))}
        {shown.length === 0 && (
          <li className="px-3 py-3 text-sm text-muted-foreground">No spells match.</li>
        )}
      </ul>
      {visible.length > shown.length && (
        <Button
          variant="ghost"
          className="h-11 w-full"
          onClick={() => setShowAll(true)}
        >
          Show {visible.length - shown.length} more
        </Button>
      )}
    </div>
  );
}
