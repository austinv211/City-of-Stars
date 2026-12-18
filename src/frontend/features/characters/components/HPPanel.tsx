import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/components/ui/card";
import { Separator } from "@/core/components/ui/separator";
import { useHpCard } from "../hooks/useHpCard";
import type { CharacterWithScores } from "../types/character.types";
import { ShortRestDialog } from "./ShortRestDialog";
import { DeathSaves } from "./hp/DeathSaves";
import { HitDiceRow } from "./hp/HitDiceRow";
import { HpValues } from "./hp/HpValues";
import { RestButtons } from "./hp/RestButtons";

interface Props {
  character: CharacterWithScores;
  constitutionScore: number;
  isOwn: boolean;
  isDM?: boolean;
  canEdit?: boolean;
  onSlotsLongRest: () => Promise<void>;
  onSlotsShortRest?: () => Promise<void>;
  onRefresh: () => void;
}

/** The sheet's Hit Points card: HP, rests, Hit Dice and death saves (#61). */
export function HPPanel({
  character,
  constitutionScore,
  isOwn,
  isDM,
  canEdit,
  ...rests
}: Props) {
  const editable = canEdit ?? (isOwn || !!isDM);
  const hp = useHpCard(character, constitutionScore, editable, rests);
  const [showShortRest, setShowShortRest] = useState(false);

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Hit Points
            </CardTitle>
            {isOwn && (
              <RestButtons
                resting={hp.rest.resting}
                disabled={hp.rest.resting || hp.saving || hp.rest.checking}
                shortDisabled={!hp.rest.limit && hp.hitDice <= 0}
                onShort={() => {
                  void hp.rest.checkLimit();
                  setShowShortRest(true);
                }}
                onLong={() => void hp.longRest()}
              />
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <HpValues
            current={hp.current}
            max={hp.max}
            temp={hp.temp}
            suggestedMax={hp.suggestedMax}
            canEdit={editable}
            onSave={hp.saveHp}
          />
          <Separator />
          <HitDiceRow
            left={hp.hitDice}
            level={character.level}
            hitDie={hp.hitDie}
            conMod={hp.conMod}
            canUse={editable}
            canReset={!!isDM}
            busy={hp.saving || hp.rollingDie}
            onUse={() => void hp.spendHitDie()}
            onReset={hp.resetHitDice}
          />
          <Separator />
          <DeathSaves
            successes={hp.successes}
            failures={hp.failures}
            canEdit={editable}
            onSuccess={(i) => hp.tapDeathSave("successes", i)}
            onFailure={(i) => hp.tapDeathSave("failures", i)}
            onClear={hp.clearDeathSaves}
          />
        </CardContent>
      </Card>

      {showShortRest && (
        <ShortRestDialog
          hitDiceCurrent={hp.hitDice}
          hitDieSize={hp.hitDie}
          conMod={hp.conMod}
          limit={hp.rest.limit}
          resting={hp.rest.resting}
          onRest={hp.shortRest}
          onClose={(rested) => {
            setShowShortRest(false);
            if (rested) rests.onRefresh();
          }}
        />
      )}
    </>
  );
}
