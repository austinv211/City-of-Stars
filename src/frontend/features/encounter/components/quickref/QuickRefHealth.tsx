import { Badge } from "@/core/components/ui/badge";
import { Separator } from "@/core/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/core/components/ui/tooltip";
import {
  CONDITION_EFFECTS,
  exhaustionD20Penalty,
} from "@/features/characters/data/rules2024";
import { HPAdjuster } from "../HPAdjuster";
import { DamageHealControl } from "../DamageHealControl";
import { SectionLabel } from "./QuickRefParts";
import type { QuickRefView } from "./useQuickRefView";

/** The quick reference's health: HP and damage, death saves, status. */

export function HpSection({ v }: { v: QuickRefView }) {
  const {
    character,
    participant,
    hpCurrent,
    hpMax,
    onApplyDamage,
    onHeal,
    onSetConcentration,
  } = v;
  return (
    <>
      <div>
        <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          Hit Points
        </span>
        <HPAdjuster current={hpCurrent} max={hpMax} />
        {character.hp_temp > 0 && (
          <Badge variant="secondary" className="mt-1 text-[10px] text-primary">
            +{character.hp_temp} temp
          </Badge>
        )}
        <div className="mt-2">
          <DamageHealControl
            participant={participant}
            onApplyDamage={onApplyDamage}
            onHeal={onHeal}
            onSetConcentration={onSetConcentration}
          />
        </div>
      </div>
    </>
  );
}

export function DeathSaves({ v }: { v: QuickRefView }) {
  const { character, isDying } = v;
  return (
    <>
      {isDying && (
        <div className="rounded-md border border-destructive/20 bg-destructive/10 p-2">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-destructive">
            Death Saves
          </p>
          <div className="flex gap-3">
            <div>
              <span className="text-success">S: </span>
              {"●".repeat(character.death_save_successes)}
              {"○".repeat(Math.max(0, 3 - character.death_save_successes))}
            </div>
            <div>
              <span className="text-destructive">F: </span>
              {"●".repeat(character.death_save_failures)}
              {"○".repeat(Math.max(0, 3 - character.death_save_failures))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function StatusSection({ v }: { v: QuickRefView }) {
  const { participant, conditions, hasStatus } = v;
  return (
    <>
      {hasStatus && (
        <>
          <Separator />
          <div className="space-y-1">
            <SectionLabel>Status</SectionLabel>
            {participant.heroic_inspiration && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Heroic Inspiration</span>
                <span className="font-semibold text-secondary">Available</span>
              </div>
            )}
            {participant.exhaustion > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Exhaustion</span>
                <span className="font-semibold text-destructive">
                  Lv {participant.exhaustion} (
                  {exhaustionD20Penalty(participant.exhaustion)} d20)
                </span>
              </div>
            )}
            {participant.concentrating_on && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Concentrating</span>
                <span className="font-semibold text-primary">
                  {participant.concentrating_on}
                </span>
              </div>
            )}
            {conditions.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {conditions.map((c) => (
                  <Tooltip key={c}>
                    <TooltipTrigger asChild>
                      <Badge
                        variant="outline"
                        className="cursor-default border-destructive/40 text-[10px] text-destructive"
                      >
                        {c}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent side="left" className="max-w-52 text-xs">
                      {(CONDITION_EFFECTS[c] as { note: string } | undefined)?.note ??
                        c}
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
