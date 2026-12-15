import { PawPrint } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { useWildShapeContext } from "../../context/wildShape";

/**
 * While shape-shifted (decision 0020): which form, what the Druid keeps, and
 * the way back. The sheet below shows the form's numbers.
 */
export function ShapeShiftBanner() {
  const shape = useWildShapeContext();
  if (!shape?.form) return null;
  return (
    <section
      aria-label="Shape-shifted"
      className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-primary/60 bg-primary/5 p-4"
    >
      <PawPrint className="h-5 w-5 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">Shape-shifted: {shape.form.name}</p>
        <p>
          Lasts up to {shape.hours} {shape.hours === 1 ? "hour" : "hours"}. Ends early on a
          Long Rest, the Incapacitated condition or 0 HP.
        </p>
        <p className="text-muted-foreground">
          AC, speed, size, STR, DEX, CON and attacks are the form&apos;s. You keep your
          HP, Hit Dice, INT, WIS, CHA, proficiencies and features, and can&apos;t cast
          spells.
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
        <p id="wild-shape-error" role="alert" className="basis-full text-sm text-destructive">
          {shape.error}
        </p>
      )}
    </section>
  );
}
