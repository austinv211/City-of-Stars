import { Button } from "@/core/components/ui/button";
import type { suggestedAC } from "../../data/rules2024";
import type { computeArmorAC } from "../../lib/armorClass";
import type { CharacterWithScores } from "../../types/character.types";

/**
 * Under the stats bar: the AC the armor (or 10 + DEX, or Unarmored Defense)
 * gives, with Use to apply it, and the effective speed when it differs.
 */
export function AcSpeedHints({
  character,
  canEdit,
  armorAC,
  armorNotProficient,
  acSug,
  effectiveSpeed,
  speedReasons,
  onSetAC,
}: {
  character: CharacterWithScores;
  canEdit: boolean;
  armorAC: ReturnType<typeof computeArmorAC> | null;
  armorNotProficient: boolean;
  acSug: ReturnType<typeof suggestedAC>;
  effectiveSpeed: number;
  speedReasons: string;
  onSetAC: (ac: number) => void;
}) {
  if (!canEdit && effectiveSpeed === character.speed) return null;
  return (
    <div className="-mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs text-muted-foreground">
      {canEdit &&
        (armorAC ? (
          <span className="flex items-center gap-1.5">
            AC from armor{" "}
            <span className="font-semibold text-foreground">{armorAC.ac}</span>
            <span className="text-muted-foreground/70">({armorAC.label})</span>
            {character.ac !== armorAC.ac && (
              <Button
                variant="ghost"
                size="sm"
                className="h-5 px-1.5 text-xs"
                onClick={() => onSetAC(armorAC.ac)}
              >
                Use
              </Button>
            )}
            {armorAC.stealthDisadvantage && (
              <span className="text-secondary">· Stealth disadv.</span>
            )}
            {armorAC.strengthShortfall > 0 && (
              <span className="text-destructive">· STR too low (−10 ft speed)</span>
            )}
            {armorNotProficient && (
              <span className="text-destructive">· Not proficient (disadvantage)</span>
            )}
          </span>
        ) : (
          <span className="flex items-center gap-1.5">
            Suggested AC{" "}
            <span className="font-semibold text-foreground">{acSug.base}</span>
            <span className="text-muted-foreground/70">(10 + DEX)</span>
            {character.ac !== acSug.base && (
              <Button
                variant="ghost"
                size="sm"
                className="h-5 px-1.5 text-xs"
                onClick={() => onSetAC(acSug.base)}
              >
                Use
              </Button>
            )}
            {acSug.unarmoredValue != null && (
              <>
                <span className="text-muted-foreground/50">·</span>
                {acSug.unarmoredLabel}{" "}
                <span className="font-semibold text-foreground">
                  {acSug.unarmoredValue}
                </span>
                {character.ac !== acSug.unarmoredValue && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-5 px-1.5 text-xs"
                    onClick={() => {
                      const { unarmoredValue } = acSug;
                      if (unarmoredValue != null) onSetAC(unarmoredValue);
                    }}
                  >
                    Use
                  </Button>
                )}
              </>
            )}
          </span>
        ))}
      {effectiveSpeed !== character.speed && (
        <span className="text-destructive">
          Effective Speed {effectiveSpeed} ft
          {speedReasons ? ` · ${speedReasons}` : ""}
        </span>
      )}
    </div>
  );
}
