import { useId, useState } from "react";
import { Input, Label, formHint, useBeasts, type MonsterContent } from "@/addons/sdk";
import { polymorphBeasts } from "./polymorph";

/** Enough to pick from without a long scroll; search finds the rest. */
const SHOWN = 30;

/**
 * Polymorph's Beasts for a target: CR at most their level (decision 0069),
 * searchable. Used by a player's cast and the DM's enemy cast (0092).
 * The caller checks a picked Beast against the target with `fitsTarget`.
 */
export function BeastPicker({
  level,
  targetName,
  picked,
  onPick,
}: {
  level: number;
  targetName: string;
  picked: MonsterContent | null;
  onPick: (beast: MonsterContent) => void;
}) {
  const searchId = useId();
  const beasts = useBeasts();
  const [search, setSearch] = useState("");
  const options = polymorphBeasts(beasts, level, search);

  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor={searchId}>Search Beasts</Label>
        <Input
          id={searchId}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          CR {level} or lower, {targetName}&apos;s level.
        </p>
      </div>
      <ul className="max-h-72 space-y-1 overflow-y-auto">
        {options.slice(0, SHOWN).map((b) => (
          <li key={b.key}>
            <button
              type="button"
              aria-pressed={picked?.key === b.key}
              onClick={() => onPick(b)}
              className={`flex min-h-14 w-full flex-col items-start gap-0.5 border px-3 py-2 text-left ${
                picked?.key === b.key
                  ? "border-primary bg-muted"
                  : "border-transparent hover:bg-muted/50"
              }`}
            >
              <span className="text-sm font-semibold">{b.name}</span>
              <span className="text-xs text-muted-foreground">{formHint(b)}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
