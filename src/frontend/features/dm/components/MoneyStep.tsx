import { useId } from "react";
import { Input } from "@/core/components/ui/input";
import { Label } from "@/core/components/ui/label";
import { cn } from "@/lib/utils";
import {
  moneyExample,
  type ChoiceResult,
  type CustomMoney,
  type MoneyChoice,
  type MoneyKind,
} from "../lib/campaignSetup";

const KINDS: { kind: MoneyKind; name: string; detail: string; dot: string }[] = [
  {
    kind: "dnd",
    name: "D&D coins",
    detail: "PP · GP · EP · SP · CP, as the rules write them",
    dot: "var(--secondary)",
  },
  {
    kind: "dollars",
    name: "Dollars",
    detail: "$ and ¢ · 1 GP = $100",
    dot: "var(--success)",
  },
  {
    kind: "credits",
    name: "Credits",
    detail: "One coin, cr · 1 GP = 10 cr",
    dot: "var(--primary)",
  },
  {
    kind: "custom",
    name: "Your own",
    detail: "Name it and say what 1 GP is worth",
    dot: "var(--muted-foreground)",
  },
];

const BLANK: CustomMoney = { name: "Crowns", symbol: "cr", gpValue: "10" };

function CustomFields({
  value,
  onChange,
}: {
  value: CustomMoney;
  onChange: (v: CustomMoney) => void;
}) {
  const ids = { name: useId(), symbol: useId(), rate: useId() };
  const field = (key: keyof CustomMoney) => ({
    value: value[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange({ ...value, [key]: e.target.value }),
    className: "h-11",
  });
  return (
    <div className="grid grid-cols-[1fr_6rem] gap-2">
      <div className="space-y-1.5">
        <Label htmlFor={ids.name}>Name</Label>
        <Input id={ids.name} {...field("name")} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={ids.symbol}>Symbol</Label>
        <Input id={ids.symbol} maxLength={4} {...field("symbol")} />
      </div>
      <div className="col-span-2 space-y-1.5">
        <Label htmlFor={ids.rate}>1 GP is worth</Label>
        <Input id={ids.rate} inputMode="numeric" {...field("gpValue")} />
      </div>
    </div>
  );
}

/** The Money step: what characters pay with, with a live example (R17). */
export function MoneyStep({
  value,
  onChange,
  result,
  intro = "What do characters pay with? Rules prices and starting gold are shown in it. You can change it later.",
}: {
  value: MoneyChoice;
  onChange: (v: MoneyChoice) => void;
  result: ChoiceResult;
  intro?: string;
}) {
  const custom = value.kind === "custom" ? value.custom : BLANK;
  const example = result.currency ? moneyExample(result.currency) : null;
  const pick = (kind: MoneyKind) =>
    onChange(kind === "custom" ? { kind, custom } : { kind });

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{intro}</p>
      <div role="radiogroup" aria-label="Money" className="space-y-2">
        {KINDS.map((k) => {
          const on = value.kind === k.kind;
          return (
            <button
              key={k.kind}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${k.name}: ${k.detail}`}
              onClick={() => pick(k.kind)}
              className={cn(
                "flex min-h-14 w-full items-center gap-3 border px-3.5 py-2 text-left",
                on ? "border-primary bg-primary/10" : "border-border bg-card",
              )}
            >
              <span
                aria-hidden="true"
                className="size-3.5 shrink-0 rounded-full"
                style={{ background: k.dot }}
              />
              <span className="flex flex-col">
                <span className="font-semibold">{k.name}</span>
                <span className="text-xs text-muted-foreground">{k.detail}</span>
              </span>
            </button>
          );
        })}
      </div>
      {value.kind === "custom" && (
        <CustomFields
          value={custom}
          onChange={(c) => onChange({ kind: "custom", custom: c })}
        />
      )}
      {result.error && (
        <p role="alert" className="text-sm text-destructive">
          {result.error}
        </p>
      )}
      {example && (
        <div aria-live="polite" className="space-y-1 bg-input p-3 text-sm">
          <span className="block text-xs text-muted-foreground">How it reads</span>
          <p>
            Longsword · <b>{example.longsword}</b>
          </p>
          <p>
            A Fighter starts with <b>{example.fighter}</b>
          </p>
        </div>
      )}
    </div>
  );
}
