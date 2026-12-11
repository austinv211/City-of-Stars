import { Button } from "@/core/components/ui/button";
import type { BuiltCharacter, RulesetIndex } from "@/lib/ruleset/engine";
import { ChoiceList } from "../choices/ChoiceList";
import { GrantSummary } from "../choices/GrantSummary";
import {
  withBonuses,
  type WizardAction,
  type WizardState,
} from "../../types/character.types";

interface Props {
  state: WizardState;
  dispatch: React.Dispatch<WizardAction>;
  onNext: () => void;
  ruleset: RulesetIndex;
  built: BuiltCharacter;
}

/**
 * Every choice the species, background and class offer at level 1, and
 * everything they give, with sources (R1, R2, R4). Next stays blocked until
 * nothing is left to pick.
 */
export function Step4_Choices({ state, dispatch, onNext, ruleset, built }: Props) {
  const open = built.pending.length;
  const totals = withBonuses(state.baseAbilityScores, built.abilityBonuses);

  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">
        Your species, background and class choices. Highlighted cards still need a pick.
      </p>

      <ChoiceList
        choices={built.choices}
        onChange={(path, values) => dispatch({ type: "SET_DECISION", path, values })}
        abilityTotals={totals}
      />

      <section
        aria-labelledby="what-you-get"
        className="space-y-3 rounded-lg border p-4"
      >
        <h3 id="what-you-get" className="font-semibold">
          What you get
        </h3>
        <GrantSummary built={built} ruleset={ruleset} />
      </section>

      <div className="space-y-2">
        <Button className="w-full" disabled={open > 0} onClick={onNext}>
          Next: Portrait
        </Button>
        {open > 0 && (
          <p className="text-center text-xs text-muted-foreground">
            Make the {open} remaining choice{open === 1 ? "" : "s"} to continue.
          </p>
        )}
      </div>
    </div>
  );
}
