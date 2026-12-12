import { RotateCcw } from "lucide-react";
import type { RebuildSource } from "../../types/character.types";

/** Says the original is safe while the player rebuilds it (decision 0011). */
export function RebuildBanner({ source }: { source: RebuildSource }) {
  return (
    <div
      role="note"
      aria-label="Rebuilding"
      className="mb-6 flex gap-3 rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm"
    >
      <RotateCcw aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <p>
        <span className="font-medium">Rebuilding {source.name}.</span>{" "}
        <span className="text-muted-foreground">
          Name, pictures, story and personality come along; every rules choice starts
          fresh. {source.name} isn&apos;t changed: this makes a new level 1 character
          you can switch to.
        </span>
      </p>
    </div>
  );
}
