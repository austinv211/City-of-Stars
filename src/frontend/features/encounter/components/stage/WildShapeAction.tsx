import { PawPrint } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { useRuleset } from "@/features/characters/hooks/useRuleset";
import { useWildShape } from "@/features/characters/hooks/useWildShape";
import { knownFormKeys } from "@/features/characters/lib/wildShapeRules";
import type { CombatantView } from "./combatantView";

/**
 * Wild Shape on the encounter screen (plan wild-forms-addon R1a): a Druid
 * shape-shifts into a known form, or returns, as its Bonus Action. The rules
 * and the Bonus Action live in useWildShape; this only lays out the choices.
 */
export function WildShapeAction({ view }: { view: CombatantView }) {
  const { character, locked } = view;
  const { ruleset } = useRuleset();
  // The character list is live, so the panel follows without a reload.
  const shape = useWildShape(character, () => undefined);
  const forms = knownFormKeys(character?.build).flatMap((k) => {
    const m = ruleset?.get("monster", k);
    return m ? [m] : [];
  });
  if (!character || (forms.length === 0 && !shape.form)) return null;

  return (
    <section aria-label="Wild Shape" className="space-y-1.5">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <PawPrint className="h-3.5 w-3.5" aria-hidden />
        Wild Shape · Bonus Action
      </p>
      {shape.form ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="min-w-0 flex-1">
            {shape.form.name} · up to {shape.hours} h
          </span>
          <Button
            size="sm"
            variant="outline"
            className="h-11"
            disabled={locked || shape.busy}
            onClick={() => void shape.revert()}
          >
            Return to normal
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {forms.map((f) => (
            <Button
              key={f.key}
              size="sm"
              variant="outline"
              className="h-11"
              disabled={locked || shape.busy}
              aria-label={`Shape-shift into ${f.name}`}
              onClick={() => void shape.shift(f.key)}
            >
              {f.name}
            </Button>
          ))}
        </div>
      )}
      {shape.error && (
        <p role="alert" className="text-sm text-destructive">
          {shape.error}
        </p>
      )}
    </section>
  );
}
