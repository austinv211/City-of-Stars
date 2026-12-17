import { PawPrint, Sparkles, WandSparkles } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { useDmView } from "@/core/hooks/useDmView";
import { useWildShapeContext } from "../../context/wildShape";

const KEEPS_FORM =
  "AC, speed, size, STR, DEX, CON and attacks are the form's. You keep your HP, Hit Dice, INT, WIS, CHA, proficiencies and features, and can't cast spells.";
const KEEPS_POLYMORPH =
  "AC, speed, size, all six ability scores and attacks are the Beast's. You keep your HP and Hit Dice, and can't speak or cast spells.";
const KEEPS_HYBRID =
  "You keep all your own numbers and gain the creature's limbs: the Wild Forms panel lists what they add. You can't cast spells.";

const TITLES = {
  wild_shape: { title: "Shape-shifted", Icon: PawPrint },
  ultimate: { title: "Ultimate form", Icon: Sparkles },
  polymorph: { title: "Polymorphed", Icon: WandSparkles },
} as const;

/**
 * While shape-shifted, in an ultimate form or polymorphed (decisions 0020,
 * 0061, 0069): which form, what the character keeps, and the way back. The
 * sheet below shows the form's numbers, or the character's own for a
 * hybrid. A Polymorph is the caster's to end, by their concentration, or
 * the DM's.
 */
export function ShapeShiftBanner() {
  const shape = useWildShapeContext();
  // Ending a Polymorph is the DM's, from the DM view (decision 0093).
  const isDM = useDmView();
  if (!shape?.change) return null;
  const polymorph = shape.change.kind === "polymorph";
  const { title, Icon } = TITLES[shape.change.kind];
  const canEnd = shape.canShift && (!polymorph || isDM);
  return (
    <section
      aria-label={title}
      className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-primary/60 bg-primary/5 p-4"
    >
      <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">
          {title}: {shape.label}
        </p>
        <p>{polymorph ? POLYMORPH_ENDS : endsLine(shape.hours)}</p>
        <p className="text-muted-foreground">{keeps(shape.change)}</p>
      </div>
      {canEnd && (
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

const POLYMORPH_ENDS =
  "Lasts up to 1 hour while the caster concentrates. Ends early when its Temporary Hit Points run out, or on a Long Rest.";

function endsLine(hours: number) {
  return `Lasts up to ${String(hours)} ${hours === 1 ? "hour" : "hours"}. Ends early on a Long Rest, the Incapacitated condition or 0 HP.`;
}

function keeps(change: { kind: string; statBlock: string | null }) {
  if (change.kind === "polymorph") return KEEPS_POLYMORPH;
  return change.statBlock ? KEEPS_FORM : KEEPS_HYBRID;
}
