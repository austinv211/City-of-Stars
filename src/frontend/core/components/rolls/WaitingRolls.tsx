import { useState } from "react";
import { Link } from "react-router";
import { Button } from "@/core/components/ui/button";
import { Dices } from "lucide-react";
import { aOrAn } from "@/core/lib/rollRequests";

export interface WaitingRoll {
  targetId: string;
  characterId: string;
  characterName: string;
  label: string;
}

const sheet = (r: WaitingRoll) => `/characters/${r.characterId}`;

/** Rolls the DM is waiting on, in the request badge's dialog (R21). */
export function WaitingRolls({
  rolls,
  onPick,
}: {
  rolls: WaitingRoll[];
  onPick?: () => void;
}) {
  return (
    <ul aria-label="Rolls to answer">
      {rolls.map((r) => (
        <li key={r.targetId} className="border-t border-border">
          <Link
            to={sheet(r)}
            onClick={onPick}
            className="flex min-h-11 items-center gap-2 py-3 text-sm hover:text-primary"
          >
            <Dices className="size-4 text-primary" aria-hidden />
            {`${r.characterName}: ${r.label}`}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * A line on every page while the DM waits on this player's roll (R21).
 * Later hides it for the rolls it shows; the badge still has them, and a
 * new request brings it back.
 */
export function RollBanner({ rolls }: { rolls: WaitingRoll[] }) {
  const [aside, setAside] = useState<string[]>([]);
  const shown = rolls.filter((r) => !aside.includes(r.targetId));
  const first = shown.at(0);
  if (!first) return null;
  const more = shown.length > 1 ? ` (and ${String(shown.length - 1)} more)` : "";
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-primary/10 px-4 py-2 text-sm"
    >
      <Dices className="size-4 text-primary" aria-hidden />
      <span className="flex-1">{`The DM asks ${first.characterName} for ${aOrAn(first.label)}${more}.`}</span>
      <Link
        to={sheet(first)}
        className="min-h-11 content-center font-medium text-primary underline-offset-2 hover:underline"
      >
        Answer
      </Link>
      <Button
        variant="ghost"
        size="sm"
        className="min-h-11"
        onClick={() => setAside(rolls.map((r) => r.targetId))}
      >
        Later
      </Button>
    </div>
  );
}
