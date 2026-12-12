import { useState } from "react";
import { Badge } from "@/core/components/ui/badge";
import { Button } from "@/core/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog";
import { Separator } from "@/core/components/ui/separator";
import type { RulesetIndex } from "@/lib/ruleset/engine";
import { useLevelUp } from "../../hooks/useLevelUp";
import { useLevelUpPlan } from "../../hooks/useLevelUpPlan";
import { useRuleset } from "../../hooks/useRuleset";
import type { CharacterWithScores } from "../../types/character.types";
import { HpStep } from "./HpStep";
import { LevelUpSummary } from "./LevelUpSummary";
import { WhatsNewStep } from "./WhatsNewStep";

interface Props {
  character: CharacterWithScores;
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}

const STEPS = ["What's new", "Hit points", "Summary"] as const;

type Plan = ReturnType<typeof useLevelUpPlan>;

/** Why Next is disabled on a step, or null when it isn't. */
function blockedReason(step: number, plan: Plan): string | null {
  if (step === 0 && plan.openChoices > 0) {
    const n = plan.openChoices;
    return `Make the ${String(n)} remaining choice${n === 1 ? "" : "s"} to continue.`;
  }
  if (step === 1 && !plan.hp.ready) return "Roll the die or take the average.";
  if (step === 2 && plan.additions === null) return "Checking the sheet…";
  return null;
}

function StepBody({
  step,
  plan,
  character,
  ruleset,
  error,
}: {
  step: number;
  plan: Plan;
  character: CharacterWithScores;
  ruleset: RulesetIndex;
  error: string | null;
}) {
  if (step === 0)
    return (
      <WhatsNewStep
        ruleset={ruleset}
        classKey={plan.classKey}
        targetLevel={plan.targetLevel}
        askSubclass={plan.askSubclass}
        subclass={plan.subclass}
        onSubclass={plan.setSubclass}
        features={plan.features}
        choices={plan.choices}
        onChoice={plan.onChoice}
        abilityTotals={plan.abilityTotals}
        slots={plan.slots}
      />
    );
  if (step === 1)
    return (
      <HpStep
        hitDie={plan.hp.hitDie}
        conMod={plan.hp.conMod}
        roll={plan.hp.roll}
        method={plan.hp.method}
        onMethod={plan.hp.setMethod}
        onRoll={plan.hp.rollDie}
        gain={plan.hp.gain}
        earlier={plan.hp.earlier}
        hpMax={character.hp_max}
      />
    );
  return (
    <LevelUpSummary
      fromLevel={character.level}
      hpMax={character.hp_max}
      hpGain={plan.hp.gain}
      subclassName={plan.subclassName}
      abilityGains={plan.gains}
      additions={plan.additions}
      error={error ?? plan.loadError}
    />
  );
}

function LevelUpSteps({
  character,
  ruleset,
  onDone,
}: {
  character: CharacterWithScores;
  ruleset: RulesetIndex;
  onDone: () => void;
}) {
  const plan = useLevelUpPlan(character, ruleset);
  const { commitLevelUp, loading, error } = useLevelUp(character);
  const [step, setStep] = useState(0);
  const why = blockedReason(step, plan);
  const last = step === STEPS.length - 1;

  async function finish() {
    await commitLevelUp({
      builds: plan.builds,
      ruleset,
      hpGain: plan.hp.gain,
      abilityGains: plan.gains,
      subclassName: plan.subclassName,
    });
    onDone();
  }

  return (
    <>
      <div className="-mx-6 min-h-0 flex-1 overflow-y-auto px-6">
        <p className="mb-1 text-xs text-muted-foreground">
          Step {step + 1} of {STEPS.length} · {STEPS[step]}
        </p>
        <Separator className="mb-4" />
        <StepBody
          step={step}
          plan={plan}
          character={character}
          ruleset={ruleset}
          error={error}
        />
      </div>
      {why && <p className="text-center text-xs text-muted-foreground">{why}</p>}
      <DialogFooter className="mt-2 gap-2">
        {step > 0 && (
          <Button variant="outline" className="h-11" onClick={() => setStep(step - 1)}>
            Back
          </Button>
        )}
        <Button
          className="h-11"
          disabled={!!why || loading}
          onClick={() => (last ? void finish() : setStep(step + 1))}
        >
          {last ? (loading ? "Applying…" : "Apply level up") : "Next"}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Mounted only while open, so every level-up starts from fresh picks. */
function LevelUpFlow({ character, onDone }: Pick<Props, "character" | "onDone">) {
  const { ruleset, error } = useRuleset();
  if (!ruleset)
    return (
      <p role={error ? "alert" : "status"} className="text-sm text-muted-foreground">
        {error ?? "Loading the rules…"}
      </p>
    );
  return <LevelUpSteps character={character} ruleset={ruleset} onDone={onDone} />;
}

export function LevelUpWizard({ character, open, onClose, onDone }: Props) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Level up to {character.level + 1}
            <Badge variant="secondary" className="text-xs">
              {character.class}
            </Badge>
          </DialogTitle>
        </DialogHeader>
        {open && <LevelUpFlow character={character} onDone={onDone} />}
      </DialogContent>
    </Dialog>
  );
}
