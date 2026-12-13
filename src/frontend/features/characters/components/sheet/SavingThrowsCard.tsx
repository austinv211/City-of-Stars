import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/components/ui/card";
import { abilityModifier, type AbilityScores } from "../../types/character.types";

const SAVING_THROW_ABILITIES = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
] as const;

interface SavingThrowsCardProps {
  final: AbilityScores;
  proficiencyBonus: number;
  savingThrowProficiencies: string[];
  canEdit: boolean;
  onSave: (next: string[]) => Promise<void>;
}

export function SavingThrowsCard({
  final,
  proficiencyBonus,
  savingThrowProficiencies,
  canEdit,
  onSave,
}: SavingThrowsCardProps) {
  const [busy, setBusy] = useState(false);
  const sign = (n: number) => (n >= 0 ? `+${String(n)}` : String(n));

  async function toggle(ability: string) {
    if (!canEdit || busy) return;
    setBusy(true);
    const has = savingThrowProficiencies.includes(ability);
    const next = has
      ? savingThrowProficiencies.filter((a) => a !== ability)
      : [...savingThrowProficiencies, ability];
    await onSave(next);
    setBusy(false);
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Saving Throw Proficiencies
          {canEdit && (
            <span className="ml-2 font-normal normal-case text-muted-foreground/70">
              · click to toggle
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {SAVING_THROW_ABILITIES.map((ability) => {
            const isProficient = savingThrowProficiencies.includes(ability);
            const mod =
              abilityModifier(final[ability]) + (isProficient ? proficiencyBonus : 0);
            return (
              <Button
                key={ability}
                type="button"
                size="sm"
                variant="ghost"
                disabled={!canEdit || busy}
                onClick={() => void toggle(ability)}
                className={`h-8 border px-3 text-xs transition-colors ${
                  canEdit ? "cursor-pointer hover:border-primary/60" : "cursor-default"
                } ${
                  isProficient
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : "border-transparent bg-muted/40 text-muted-foreground"
                }`}
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${isProficient ? "bg-primary" : "border border-muted-foreground/40"}`}
                />
                <span className="font-medium uppercase">{ability.slice(0, 3)}</span>
                <span className="font-bold">{sign(mod)}</span>
              </Button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
