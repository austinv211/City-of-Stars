import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import { MeterSegments } from "@/core/components/MeterSegments";

/** A new campaign's Mechanics page (R1): what this is, and one example to start from. */
export function MechanicsEmpty({
  onExample,
  onNewMeter,
}: {
  onExample: () => Promise<void>;
  onNewMeter: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <section className="space-y-4 border border-border bg-card p-5">
      <h2 className="text-lg font-semibold">Build your campaign's own rules</h2>
      <p className="max-w-prose text-sm text-muted-foreground">
        Meters track things like corruption, heat or a ticking clock. Abilities spend
        them, and triggers link them: "When a long rest ends, add 1 to the Doom Clock."
      </p>
      <div className="space-y-2 border border-border p-4">
        <p className="font-medium">Example: Doom Clock</p>
        <MeterSegments
          label="Doom Clock example"
          value={2}
          min={0}
          max={6}
          color="rose"
        />
        <p className="text-sm text-muted-foreground">
          A party meter that ticks up after every long rest, and tells you when the
          ritual completes at 6.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void onExample().finally(() => setBusy(false));
          }}
        >
          Add this example
        </Button>
        <Button variant="outline" onClick={onNewMeter}>
          Start from scratch
        </Button>
      </div>
    </section>
  );
}
