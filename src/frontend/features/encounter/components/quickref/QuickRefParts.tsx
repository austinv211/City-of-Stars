import type { ReactNode } from "react";
import { useHoverPopover } from "@/core/hooks/useHoverPopover";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/components/ui/popover";
import { Badge } from "@/core/components/ui/badge";
import { RichText } from "@/core/components/RichText";
import { computeAttackRoll } from "@/features/characters/types/character.types";
import type {
  CharacterAttack,
  CharacterSpell,
  CharacterWithScores,
} from "@/features/characters/types/character.types";
import { MASTERY_INFO } from "@/features/characters/data/rules2024";
import { sign } from "./quickRefData";

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
      {children}
    </p>
  );
}

export function SpellPopover({ spell }: { spell: CharacterSpell }) {
  const levelLabel = spell.level === 0 ? "Cantrip" : `Level ${String(spell.level)}`;
  const hover = useHoverPopover();
  return (
    <Popover open={hover.open} onOpenChange={hover.setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onMouseEnter={hover.onMouseEnter}
          onMouseLeave={hover.onMouseLeave}
          className="group flex w-full items-center justify-between gap-1.5 rounded px-2 py-1 text-left transition-colors hover:bg-accent/40"
        >
          <span className="truncate text-xs text-muted-foreground group-hover:text-foreground">
            {spell.name}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            {spell.concentration && (
              <span className="text-[9px] font-bold text-secondary">C</span>
            )}
            {spell.damage_dice && (
              <span className="text-[9px] text-muted-foreground">
                {spell.damage_dice}
              </span>
            )}
          </div>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="left"
        align="start"
        className="w-72 space-y-2 p-3"
        onMouseEnter={hover.onMouseEnter}
        onMouseLeave={hover.onMouseLeave}
      >
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold leading-tight">{spell.name}</p>
          <div className="flex shrink-0 gap-1">
            <Badge variant="secondary" className="text-[10px]">
              {levelLabel}
            </Badge>
            {spell.school && (
              <Badge variant="outline" className="text-[10px]">
                {spell.school}
              </Badge>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          {spell.casting_time && (
            <>
              <span className="font-medium text-foreground">Casting Time</span>
              <span>{spell.casting_time}</span>
            </>
          )}
          {spell.range_text && (
            <>
              <span className="font-medium text-foreground">Range</span>
              <span>{spell.range_text}</span>
            </>
          )}
          {spell.components && spell.components.length > 0 && (
            <>
              <span className="font-medium text-foreground">Components</span>
              <span>{spell.components.join(", ")}</span>
            </>
          )}
          {spell.damage_dice && (
            <>
              <span className="font-medium text-foreground">Damage</span>
              <span>
                {spell.damage_dice}
                {spell.damage_type ? ` ${spell.damage_type}` : ""}
              </span>
            </>
          )}
          {spell.concentration && (
            <>
              <span className="font-medium text-foreground">Concentration</span>
              <span>Yes</span>
            </>
          )}
          {spell.is_ritual && (
            <>
              <span className="font-medium text-foreground">Ritual</span>
              <span>Yes</span>
            </>
          )}
        </div>

        {spell.description && (
          <RichText
            source="srd"
            size="xs"
            className="max-h-40 overflow-y-auto border-t pt-2 text-muted-foreground"
          >
            {spell.description}
          </RichText>
        )}
      </PopoverContent>
    </Popover>
  );
}

export function AttackRow({
  attack,
  character,
}: {
  attack: CharacterAttack;
  character: CharacterWithScores;
}) {
  const hover = useHoverPopover();
  const { attackMod, damageMod, diceCount } = computeAttackRoll(character, attack);
  return (
    <Popover open={hover.open} onOpenChange={hover.setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onMouseEnter={hover.onMouseEnter}
          onMouseLeave={hover.onMouseLeave}
          className="group flex w-full items-center justify-between gap-1.5 rounded px-2 py-1 text-left transition-colors hover:bg-accent/40"
        >
          <span className="truncate text-xs text-muted-foreground group-hover:text-foreground">
            {attack.name}
          </span>
          <span className="shrink-0 text-[10px] text-muted-foreground">
            {sign(attackMod)} · {diceCount}d{attack.dice_sides}
            {sign(damageMod)}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="left"
        align="start"
        className="w-64 space-y-2 p-3"
        onMouseEnter={hover.onMouseEnter}
        onMouseLeave={hover.onMouseLeave}
      >
        <p className="text-sm font-semibold">{attack.name}</p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
          <span className="text-muted-foreground">Attack</span>
          <span>{sign(attackMod)} to hit</span>
          <span className="text-muted-foreground">Damage</span>
          <span>
            {diceCount}d{attack.dice_sides}
            {sign(damageMod)} {attack.damage_type}
          </span>
          <span className="text-muted-foreground">Type</span>
          <span>
            {attack.is_spell ? "Spell" : attack.is_ranged ? "Ranged" : "Melee"}
          </span>
          {(attack.is_finesse ||
            attack.is_thrown ||
            attack.is_light ||
            attack.versatile_sides) && (
            <>
              <span className="text-muted-foreground">Properties</span>
              <span>
                {[
                  attack.is_finesse && "Finesse",
                  attack.is_thrown && "Thrown",
                  attack.is_light && "Light",
                  attack.versatile_sides &&
                    `Versatile d${String(attack.versatile_sides)}`,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            </>
          )}
          {attack.mastery && (
            <>
              <span className="text-muted-foreground">Mastery</span>
              <span>{attack.mastery}</span>
            </>
          )}
        </div>
        {attack.mastery && (
          <p className="border-t pt-2 text-[11px] text-muted-foreground">
            {MASTERY_INFO[attack.mastery as keyof typeof MASTERY_INFO]}
          </p>
        )}
        {attack.notes && (
          <p className="border-t pt-2 text-xs text-muted-foreground">{attack.notes}</p>
        )}
      </PopoverContent>
    </Popover>
  );
}
