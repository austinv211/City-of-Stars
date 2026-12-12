import type { ChoiceState, RulesetIndex } from "@/lib/ruleset/engine";
import { subclassChoice } from "../../lib/subclassChoice";
import type { Ability } from "@/lib/ruleset/schema";
import { ChoiceList } from "../choices/ChoiceList";
import { ChoicePicker } from "../choices/ChoicePicker";
import { SpellSlotGrid } from "./SpellSlotGrid";

interface Props {
  ruleset: RulesetIndex;
  classKey: string;
  targetLevel: number;
  /** Shown only when this level reaches the subclass level with none chosen. */
  askSubclass: boolean;
  subclass: string | null;
  onSubclass: (key: string | null) => void;
  features: { name: string; summary: string | null; source: string }[];
  choices: ChoiceState[];
  onChoice: (path: string, values: string[]) => void;
  abilityTotals: Partial<Record<Ability, number>>;
  slots: number[];
}

/** Level-up step 1: the subclass, new features and the choices this level brings (R3). */
export function WhatsNewStep(props: Props) {
  const { ruleset, classKey, targetLevel, askSubclass, subclass, features, choices } =
    props;
  return (
    <div className="space-y-5">
      {askSubclass && (
        <ChoicePicker
          choice={subclassChoice(ruleset, classKey, subclass)}
          onChange={(values) => props.onSubclass(values[0] ?? null)}
        />
      )}

      <section aria-labelledby="levelup-features" className="space-y-2">
        <h3 id="levelup-features" className="font-semibold">
          New at level {targetLevel}
        </h3>
        {features.length === 0 ? (
          <p className="text-sm italic text-muted-foreground">
            No new features at this level.
          </p>
        ) : (
          <ul className="space-y-2">
            {features.map((f) => (
              <li key={`${f.source}|${f.name}`} className="text-sm">
                <span className="font-medium">{f.name}</span>
                <span className="text-xs text-muted-foreground"> · {f.source}</span>
                {f.summary && (
                  <p className="text-xs text-muted-foreground">{f.summary}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <SpellSlotGrid slots={props.slots} level={targetLevel} />

      {choices.length > 0 && (
        <ChoiceList
          choices={choices}
          onChange={props.onChoice}
          abilityTotals={props.abilityTotals}
        />
      )}
    </div>
  );
}
