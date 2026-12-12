const SLOT_LEVEL_LABELS = [
  "1st",
  "2nd",
  "3rd",
  "4th",
  "5th",
  "6th",
  "7th",
  "8th",
  "9th",
];

/** The slot totals a class has at a level; nothing for non-casters. */
export function SpellSlotGrid({ slots, level }: { slots: number[]; level: number }) {
  if (!slots.some((s) => s > 0)) return null;
  return (
    <div className="rounded-md bg-muted/40 p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Spell slots at level {level}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {slots.map((count, i) =>
          count > 0 ? (
            <div
              key={SLOT_LEVEL_LABELS[i]}
              className="flex min-w-[36px] flex-col items-center rounded border bg-card px-2 py-1"
            >
              <span className="text-[10px] leading-none text-muted-foreground">
                {SLOT_LEVEL_LABELS[i]}
              </span>
              <span className="text-base font-bold leading-tight">{count}</span>
            </div>
          ) : null,
        )}
      </div>
    </div>
  );
}
