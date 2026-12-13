import { Separator } from "@/core/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/core/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { QuickRefView } from "./useQuickRefView";
import {
  abilityModifier,
  passiveScore,
} from "@/features/characters/types/character.types";
import {
  ABBRS,
  ABILITIES,
  SAVE_DESC,
  SKILL_ABILITY,
  SKILL_DESC,
  sign,
} from "./quickRefData";
import { SectionLabel } from "./QuickRefParts";

/** The quick reference's numbers: stats, abilities, saves, defenses, skills. */

export function DerivedStats({ v }: { v: QuickRefView }) {
  const { character, derived, initiativeMod } = v;
  return (
    <>
      <div className="grid grid-cols-4 gap-1 text-center">
        {[
          {
            label: "AC",
            value: character.ac ?? "—",
            tip: "Armour Class — attacks must meet or beat this to hit.",
          },
          {
            label: "Spd",
            value: character.speed,
            tip: `Movement speed per turn in feet.`,
          },
          {
            label: "Init",
            value: sign(initiativeMod),
            tip: "Initiative bonus (DEX mod) rolled at start of combat.",
          },
          {
            label: "Prof",
            value: sign(derived.proficiencyBonus),
            tip: "Proficiency bonus added to proficient skills, saves, and attacks.",
          },
        ].map(({ label, value, tip }) => (
          <Tooltip key={label}>
            <TooltipTrigger asChild>
              <div className="cursor-default rounded bg-muted/40 px-0.5 py-1">
                <p className="mb-0.5 text-[9px] leading-none text-muted-foreground">
                  {label}
                </p>
                <p className="text-sm font-bold">{value}</p>
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-48 text-xs">
              {tip}
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </>
  );
}

export function PassivePerception({ v }: { v: QuickRefView }) {
  const { character, final, derived, joat } = v;
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex cursor-default items-center justify-between px-0.5 text-muted-foreground">
            <span>Passive Perception</span>
            <span className="font-semibold text-foreground">
              {passiveScore(
                final,
                derived.proficiencyBonus,
                "Perception",
                character.proficiencies,
                joat,
              )}
            </span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="left" className="max-w-48 text-xs">
          10 + Perception modifier. Used when not actively searching.
        </TooltipContent>
      </Tooltip>
    </>
  );
}

export function AbilityGrid({ v }: { v: QuickRefView }) {
  const { final } = v;
  return (
    <>
      <div>
        <SectionLabel>Abilities</SectionLabel>
        <div className="grid grid-cols-3 gap-1 text-center">
          {ABILITIES.map((ability, i) => {
            const mod = abilityModifier(final[ability]);
            const abbr = ABBRS[i];
            return (
              <Tooltip key={ability}>
                <TooltipTrigger asChild>
                  <div className="cursor-default rounded bg-muted/40 py-1">
                    <p className="mb-0.5 text-[9px] leading-none text-muted-foreground">
                      {abbr}
                    </p>
                    <p className="text-sm font-black">{sign(mod)}</p>
                    <p className="text-[9px] leading-none text-muted-foreground">
                      {final[ability]}
                    </p>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  {ability.charAt(0).toUpperCase() + ability.slice(1)} {final[ability]}{" "}
                  — mod {sign(mod)}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </div>
    </>
  );
}

export function SaveGrid({ v }: { v: QuickRefView }) {
  const { derived, mods, saveProfAbbrs } = v;
  return (
    <>
      <div>
        <SectionLabel>Saving Throws</SectionLabel>
        <div className="grid grid-cols-3 gap-1">
          {ABBRS.map((abbr, i) => {
            const ability = ABILITIES[i];
            const isProficient = saveProfAbbrs.includes(abbr);
            const mod = isProficient
              ? mods[ability] + derived.proficiencyBonus
              : mods[ability];
            return (
              <Tooltip key={abbr}>
                <TooltipTrigger asChild>
                  <div
                    className={cn(
                      "cursor-default rounded px-1.5 py-1 text-center",
                      isProficient ? "bg-primary/10" : "bg-muted/40",
                    )}
                  >
                    <p
                      className={cn(
                        "mb-0.5 text-[9px] leading-none",
                        isProficient ? "text-primary" : "text-muted-foreground",
                      )}
                    >
                      {abbr}
                      {isProficient ? " ★" : ""}
                    </p>
                    <p
                      className={cn(
                        "text-xs font-bold",
                        isProficient ? "text-primary" : "",
                      )}
                    >
                      {sign(mod)}
                    </p>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-44 text-xs">
                  <p className="mb-0.5 font-semibold">
                    {ability.charAt(0).toUpperCase() + ability.slice(1)} Save
                    {isProficient ? " (proficient)" : ""}
                  </p>
                  <p>{SAVE_DESC[abbr]}</p>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </div>
    </>
  );
}

export function DefensesSection({ v }: { v: QuickRefView }) {
  const { character, senses, movement, defenses, hasDefSenses } = v;
  return (
    <>
      {hasDefSenses && (
        <>
          <Separator />
          <div className="space-y-1">
            <SectionLabel>Defenses &amp; Senses</SectionLabel>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Size</span>
              <span className="font-semibold">{character.size}</span>
            </div>
            {senses.map((s) => (
              <div key={s.label} className="flex items-center justify-between">
                <span className="text-muted-foreground">{s.label}</span>
                <span className="font-semibold">{s.v} ft</span>
              </div>
            ))}
            {movement.map((m) => (
              <div key={m.label} className="flex items-center justify-between">
                <span className="text-muted-foreground">{m.label} Speed</span>
                <span className="font-semibold">{m.v} ft</span>
              </div>
            ))}
            {defenses.map((d) => (
              <div key={d.label} className="flex items-start justify-between gap-2">
                <span className="shrink-0 text-muted-foreground">{d.label}</span>
                <span className="text-right font-medium capitalize">
                  {d.v.join(", ")}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export function SkillsSection({ v }: { v: QuickRefView }) {
  const { proficientSkills, skillMod } = v;
  return (
    <>
      {proficientSkills.length > 0 && (
        <>
          <Separator />
          <div>
            <SectionLabel>Skills</SectionLabel>
            <div className="space-y-0.5">
              {proficientSkills.map((prof) => {
                const mod = skillMod(prof.skill);
                return (
                  <Tooltip key={prof.id}>
                    <TooltipTrigger asChild>
                      <div className="flex cursor-default items-center justify-between rounded px-2 py-0.5 transition-colors hover:bg-accent/30">
                        <span className="text-xs text-muted-foreground">
                          {prof.skill}
                          {prof.is_expertise ? " ★★" : " ★"}
                        </span>
                        <span className="text-xs font-semibold">{sign(mod)}</span>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="left" className="max-w-52 space-y-1 text-xs">
                      <p className="font-semibold">
                        {prof.skill} ({SKILL_ABILITY[prof.skill]})
                        {prof.is_expertise ? " — Expertise" : " — Proficient"}
                      </p>
                      <p>{SKILL_DESC[prof.skill]}</p>
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          </div>
        </>
      )}
    </>
  );
}
