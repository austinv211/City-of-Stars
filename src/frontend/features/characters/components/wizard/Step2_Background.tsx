import { Button } from "@/core/components/ui/button";
import { cn } from "@/lib/utils";
import { Label } from "@/core/components/ui/label";
import { Textarea } from "@/core/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/components/ui/select";
import type { RulesetIndex } from "@/lib/ruleset/engine";
import { ALIGNMENTS } from "../../data/dnd2024.constants";
import { capitalize, nameOf } from "../../lib/grantLabels";
import { suggestedSplit } from "../../lib/backgroundSplit";
import type { AbilityName } from "../../types/character.types";
import type { WizardState, WizardAction } from "../../types/wizard.types";

interface Props {
  state: WizardState;
  dispatch: React.Dispatch<WizardAction>;
  onNext: () => void;
  ruleset: RulesetIndex;
}

type Split = "2-1" | "1-1-1";

function splitOf(bonuses: WizardState["backgroundAbilities"]): Split {
  return Object.values(bonuses).includes(2) ? "2-1" : "1-1-1";
}

/** The 2024 rule: +2 and +1 to two of the three, or +1 to all three. */
function isValidBackgroundSplit(
  bonuses: WizardState["backgroundAbilities"],
  allowed: readonly string[],
): boolean {
  const entries = Object.entries(bonuses).filter(([, v]) => v);
  const shape = entries
    .map(([, v]) => v)
    .sort()
    .join(",");
  return (
    entries.every(([a]) => allowed.includes(a)) &&
    (shape === "1,2" || shape === "1,1,1")
  );
}

function AbilitySplit({
  options,
  primaries,
  value,
  onChange,
}: {
  options: readonly AbilityName[];
  /** The class's main abilities, which the +2/+1 favours by default. */
  primaries: readonly AbilityName[];
  value: WizardState["backgroundAbilities"];
  onChange: (next: WizardState["backgroundAbilities"]) => void;
}) {
  const split = splitOf(value);
  const plusTwo = options.find((a) => value[a] === 2) ?? options[0];
  const plusOne =
    options.find((a) => value[a] === 1 && a !== plusTwo) ??
    options.find((a) => a !== plusTwo);

  const setSplit = (next: Split) =>
    onChange(
      next === "1-1-1"
        ? Object.fromEntries(options.map((a) => [a, 1]))
        : suggestedSplit(options, primaries),
    );
  const setPair = (two: AbilityName, one: AbilityName | undefined) =>
    onChange(one && one !== two ? { [two]: 2, [one]: 1 } : { [two]: 2 });

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">Ability score increases</legend>
      <div
        role="radiogroup"
        aria-label="Increase split"
        className="grid grid-cols-2 border border-border/60"
      >
        {(["2-1", "1-1-1"] as const).map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={split === s}
            onClick={() => setSplit(s)}
            className={cn(
              "h-11 text-sm font-medium transition-colors",
              split === s
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {s === "2-1" ? "+2 and +1" : "+1 to all three"}
          </button>
        ))}
      </div>
      {split === "2-1" ? (
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="char-bonus-primary">+2 Ability Score</Label>
            <Select
              value={plusTwo}
              onValueChange={(v) =>
                setPair(
                  v as AbilityName,
                  plusOne === v ? options.find((a) => a !== v) : plusOne,
                )
              }
            >
              <SelectTrigger id="char-bonus-primary">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {options.map((a) => (
                  <SelectItem key={a} value={a}>
                    {capitalize(a)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="char-bonus-secondary">+1 Ability Score</Label>
            <Select
              value={plusOne}
              onValueChange={(v) => setPair(plusTwo, v as AbilityName)}
            >
              <SelectTrigger id="char-bonus-secondary">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {options
                  .filter((a) => a !== plusTwo)
                  .map((a) => (
                    <SelectItem key={a} value={a}>
                      {capitalize(a)}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {options.map((a) => `${capitalize(a)} +1`).join(", ")}
        </p>
      )}
    </fieldset>
  );
}

/** The background's fixed grants, so the player knows what they're picking. */
function BackgroundGrants({
  ruleset,
  backgroundKey,
}: {
  ruleset: RulesetIndex;
  backgroundKey: string;
}) {
  const bg = ruleset.get("background", backgroundKey);
  if (!bg) return null;
  const rows: [string, string][] = [];
  for (const g of bg.grants) {
    if (g.type === "feat") rows.push(["Origin feat", nameOf(ruleset, "feat", g.value)]);
    else if (g.type === "skill")
      rows.push(["Skill", nameOf(ruleset, "skill", g.value)]);
    else if (g.type === "tool") rows.push(["Tool", nameOf(ruleset, "tool", g.value)]);
    else if (g.type === "choice") rows.push([g.label, "You pick this in step 4, Choices"]);
  }
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg border bg-muted/30 p-3 text-sm">
      {rows.map(([label, value], i) => (
        <div key={`${label}-${String(i)}`} className="contents">
          <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Step2_Background({ state, dispatch, onNext, ruleset }: Props) {
  const bg = ruleset.get("background", state.background);
  const primaries = ruleset.get("class", state.characterClass)?.primaryAbilities ?? [];
  const isValid =
    !!bg && isValidBackgroundSplit(state.backgroundAbilities, bg.abilityOptions);

  function set<K extends keyof WizardState>(field: K, value: WizardState[K]) {
    dispatch({ type: "SET_FIELD", field, value });
  }

  function handleBackgroundChange(key: string) {
    const found = ruleset.get("background", key);
    set("background", key);
    if (found) set("backgroundAbilities", suggestedSplit(found.abilityOptions, primaries));
  }

  const alignment = ALIGNMENTS.find((a) => a.name === state.alignment);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="char-background">Background</Label>
        <Select value={state.background} onValueChange={handleBackgroundChange}>
          <SelectTrigger id="char-background">
            <SelectValue placeholder="Choose a background" />
          </SelectTrigger>
          <SelectContent>
            {[...ruleset.all("background")]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((b) => (
                <SelectItem key={b.key} value={b.key}>
                  {b.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        {bg && <p className="text-xs italic text-muted-foreground">{bg.summary}</p>}
      </div>

      {bg && <BackgroundGrants ruleset={ruleset} backgroundKey={bg.key} />}

      {bg && (
        <AbilitySplit
          options={bg.abilityOptions}
          primaries={primaries}
          value={state.backgroundAbilities}
          onChange={(v) => set("backgroundAbilities", v)}
        />
      )}

      <div className="space-y-2">
        <Label htmlFor="char-alignment">
          Alignment <span className="text-muted-foreground">(optional)</span>
        </Label>
        <Select value={state.alignment} onValueChange={(v) => set("alignment", v)}>
          <SelectTrigger id="char-alignment">
            <SelectValue placeholder="Choose alignment (optional)" />
          </SelectTrigger>
          <SelectContent>
            {ALIGNMENTS.map((a) => (
              <SelectItem key={a.name} value={a.name}>
                {a.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {alignment && (
          <p className="text-xs italic text-muted-foreground">
            {alignment.description}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="char-backstory">
          Backstory <span className="text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id="char-backstory"
          placeholder="Share your character's history, motivations, and goals..."
          value={state.backstory}
          onChange={(e) => set("backstory", e.target.value)}
          rows={5}
        />
      </div>

      <Button className="w-full" disabled={!isValid} onClick={onNext}>
        Next: Ability Scores
      </Button>
    </div>
  );
}
