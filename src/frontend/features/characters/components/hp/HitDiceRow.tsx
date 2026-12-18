import { Button } from "@/core/components/ui/button";

/** Hit Dice left, a Use button that rolls one, and the DM's Reset. */
export function HitDiceRow({
  left,
  level,
  hitDie,
  conMod,
  canUse,
  canReset,
  busy,
  onUse,
  onReset,
}: {
  left: number;
  level: number;
  hitDie: number;
  conMod: number;
  canUse: boolean;
  canReset: boolean;
  busy: boolean;
  onUse: () => void;
  onReset: () => void;
}) {
  const bonus = conMod >= 0 ? `+${String(conMod)}` : String(conMod);
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs text-muted-foreground">Hit Dice</p>
        <p className="text-sm font-semibold">
          {left}/{level}d{hitDie}
        </p>
      </div>
      <div className="flex gap-1.5">
        {canUse && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            disabled={left <= 0 || busy}
            onClick={onUse}
          >
            Use (1d{hitDie}
            {bonus})
          </Button>
        )}
        {canReset && (
          <Button
            size="sm"
            variant="ghost"
            className="h-7 text-xs"
            disabled={left >= level || busy}
            onClick={onReset}
          >
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}
