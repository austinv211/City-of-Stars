import { Check, ChevronDown } from "lucide-react";
import { RichText } from "@/core/components/RichText";
import { cn } from "@/lib/utils";
import type { ChoiceOption, SpellFacts } from "@/lib/ruleset/engine";
import { levelName } from "./picks";

/** One spell in a spell choice: a compact line of facts, details on request. */

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function facts(spell: SpellFacts): string {
  const level = spell.level === 0 ? "Cantrip" : `${levelName(spell.level)} level`;
  // "Reaction, which you take when…": the trigger is in the description.
  const casting = spell.castingTime.split(",")[0];
  return [level, capitalize(spell.school), casting, spell.range].join(" · ");
}

function Badge({ children, tone }: { children: string; tone: "primary" | "muted" }) {
  return (
    <span
      className={cn(
        "rounded-sm px-1.5 py-px text-[0.6875rem] font-medium leading-4",
        tone === "primary"
          ? "bg-primary/15 text-primary"
          : "bg-muted text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

interface Props {
  option: ChoiceOption & { spell: SpellFacts };
  selected: boolean;
  single: boolean;
  blocked: boolean;
  expanded: boolean;
  onToggle: () => void;
  onExpand: () => void;
}

export function SpellRow({
  option,
  selected,
  single,
  blocked,
  expanded,
  onToggle,
  onExpand,
}: Props) {
  const { spell } = option;
  return (
    <li
      className={cn(
        "border-b border-border/60 last:border-b-0",
        selected && "bg-primary/10",
      )}
    >
      <div className="flex items-stretch">
        <button
          type="button"
          role={single ? "radio" : "checkbox"}
          aria-checked={selected}
          data-option
          disabled={blocked}
          onClick={onToggle}
          className={cn(
            "flex min-h-11 min-w-0 flex-1 items-start gap-3 px-3 py-2 text-left",
            "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary/50",
            blocked ? "cursor-not-allowed opacity-40" : "hover:bg-primary/5",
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
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-medium">{option.label}</span>
              {spell.damage && <Badge tone="primary">{spell.damage}</Badge>}
              {spell.concentration && <Badge tone="muted">Concentration</Badge>}
              {spell.ritual && <Badge tone="muted">Ritual</Badge>}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {facts(spell)}
            </span>
          </span>
        </button>
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={`Details: ${option.label}`}
          onClick={onExpand}
          className="flex w-11 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary/50"
        >
          <ChevronDown
            className={cn("size-4 transition-transform", expanded && "rotate-180")}
          />
        </button>
      </div>
      {expanded && (
        <div className="border-t border-border/40 bg-muted/30 px-3 py-2 pl-10">
          <RichText source="srd" size="xs">
            {spell.summary}
          </RichText>
        </div>
      )}
    </li>
  );
}
