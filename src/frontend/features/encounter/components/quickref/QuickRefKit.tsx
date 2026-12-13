import { Badge } from "@/core/components/ui/badge";
import { Separator } from "@/core/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/core/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { QuickRefView } from "./useQuickRefView";
import { AttackRow, SectionLabel, SpellPopover } from "./QuickRefParts";

/** The quick reference's kit: attacks, spells, slots, resources, features. */

export function AttacksSection({ v }: { v: QuickRefView }) {
  const { character, attacks } = v;
  return (
    <>
      {attacks.length > 0 && (
        <>
          <Separator />
          <div>
            <SectionLabel>Attacks</SectionLabel>
            <div className="space-y-0.5">
              {attacks.map((atk) => (
                <AttackRow key={atk.id} attack={atk} character={character} />
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}

export function CantripsSection({ v }: { v: QuickRefView }) {
  const { cantrips } = v;
  return (
    <>
      {cantrips.length > 0 && (
        <>
          <Separator />
          <div>
            <SectionLabel>Cantrips</SectionLabel>
            <div className="space-y-0.5">
              {cantrips.map((s) => (
                <SpellPopover key={s.id} spell={s} />
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}

export function SpellSlotsSection({ v }: { v: QuickRefView }) {
  const { slots, expend, recover, hasSpellSlots } = v;
  return (
    <>
      {hasSpellSlots && (
        <>
          <Separator />
          <div>
            <SectionLabel>Spell Slots</SectionLabel>
            <div className="space-y-1.5">
              {slots
                .filter((s) => s.slots_total > 0)
                .map((slot) => {
                  const available = slot.slots_total - slot.slots_expended;
                  return (
                    <div key={slot.spell_level} className="flex items-center gap-1.5">
                      <span className="w-5 text-[10px] text-muted-foreground">
                        L{slot.spell_level}
                      </span>
                      <div className="flex flex-1 gap-0.5">
                        {Array.from({ length: slot.slots_total }, (_, i) => (
                          <button
                            key={i}
                            type="button"
                            aria-label={`Level ${String(slot.spell_level)} slot ${String(i + 1)}: ${i < available ? "available, tap to use" : "used, tap to recover"}`}
                            onClick={() =>
                              void (i < available
                                ? expend(slot.spell_level)
                                : recover(slot.spell_level))
                            }
                            className={cn(
                              "h-4 w-4 rounded-full border transition-colors",
                              i < available
                                ? "border-primary bg-primary hover:opacity-70"
                                : "border-muted-foreground/40 bg-transparent hover:border-primary",
                            )}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {available}/{slot.slots_total}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </>
      )}
    </>
  );
}

export function PreparedSpellsSection({ v }: { v: QuickRefView }) {
  const { preparedSpells, spellLevels } = v;
  return (
    <>
      {preparedSpells.length > 0 && (
        <>
          <Separator />
          <div>
            <SectionLabel>Spells</SectionLabel>
            <div className="space-y-2">
              {spellLevels.map((level) => {
                const levelSpells = preparedSpells.filter((s) => s.level === level);
                return (
                  <div key={level}>
                    <p className="mb-0.5 px-2 text-[10px] text-muted-foreground">
                      Level {level}
                    </p>
                    <div className="space-y-0.5">
                      {levelSpells.map((s) => (
                        <SpellPopover key={s.id} spell={s} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </>
  );
}

export function ResourcesSection({ v }: { v: QuickRefView }) {
  const { resources } = v;
  return (
    <>
      {resources.length > 0 && (
        <>
          <Separator />
          <div>
            <SectionLabel>Resources</SectionLabel>
            <div className="space-y-0.5">
              {resources.map((r) => (
                <div key={r.id} className="flex items-center justify-between px-2">
                  <span className="text-muted-foreground">{r.name}</span>
                  <span className="font-semibold tabular-nums">
                    {r.current}/{r.max}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}

export function FeaturesSection({ v }: { v: QuickRefView }) {
  const { features } = v;
  return (
    <>
      {features.length > 0 && (
        <>
          <Separator />
          <div>
            <SectionLabel>Features &amp; Traits</SectionLabel>
            <div className="flex flex-wrap gap-1">
              {features.map((f) => (
                <Tooltip key={f.id}>
                  <TooltipTrigger asChild>
                    <Badge variant="secondary" className="cursor-default text-[10px]">
                      {f.name}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent side="left" className="max-w-60 text-xs">
                    {f.description ?? f.name}
                    {f.choice ? ` — ${f.choice}` : ""}
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}

export function FooterSection({ v }: { v: QuickRefView }) {
  const { character, hitDieSize } = v;
  return (
    <>
      <div className="space-y-1 text-muted-foreground">
        <div className="flex items-center justify-between">
          <span>Hit Dice</span>
          <span className="font-semibold text-foreground">
            {character.hit_dice_current ?? character.level}/{character.level}d
            {hitDieSize}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>{character.name}</span>
          <span className="font-semibold text-foreground">
            {character.class} {character.level}
            {character.subclass ? ` · ${character.subclass}` : ""}
          </span>
        </div>
      </div>
    </>
  );
}
