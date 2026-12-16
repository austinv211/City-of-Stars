import { PawPrint, Sparkles } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { useWildShapeContext } from "../../context/wildShape";

const KEEPS_FORM =
  "AC, speed, size, STR, DEX, CON and attacks are the form's. You keep your HP, Hit Dice, INT, WIS, CHA, proficiencies and features, and can't cast spells.";
const KEEPS_HYBRID =
  "You keep all your own numbers and gain the creature's limbs: the Wild Forms panel lists what they add. You can't cast spells.";

/**
 * While shape-shifted or in an ultimate form (decisions 0020, 0061): which
 * form, what the character keeps, and the way back. The sheet below shows
 * the form's numbers, or the character's own for a hybrid.
 */
export function ShapeShiftBanner() {
  const shape = useWildShapeContext();
  if (!shape?.change) return null;
  const ultimate = shape.change.kind === "ultimate";
  const Icon = ultimate ? Sparkles : PawPrint;
  return (
    <section
      aria-label={ultimate ? "Ultimate form" : "Shape-shifted"}
      className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-primary/60 bg-primary/5 p-4"
    >
      <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">
          {ultimate ? "Ultimate form" : "Shape-shifted"}: {shape.label}
        </p>
        <p>
          Lasts up to {shape.hours} {shape.hours === 1 ? "hour" : "hours"}. Ends early
          on a Long Rest, the Incapacitated condition or 0 HP.
        </p>
        <p className="text-muted-foreground">
          {shape.change.statBlock ? KEEPS_FORM : KEEPS_HYBRID}
        </p>
      </div>
      {shape.canShift && (
        <Button
          aria-describedby={shape.error ? "wild-shape-error" : undefined}
          className="h-11"
          variant="outline"
          disabled={shape.busy}
          onClick={() => void shape.revert()}
        >
          Return to normal
        </Button>
      )}
      {shape.error && (
        <p
          id="wild-shape-error"
          role="alert"
          className="basis-full text-sm text-destructive"
        >
          {shape.error}
        </p>
      )}
    </section>
  );
}
