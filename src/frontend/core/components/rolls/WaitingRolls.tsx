import { Link } from "react-router";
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

/** A line on every page while the DM waits on this player's roll (R21). */
export function RollBanner({ rolls }: { rolls: WaitingRoll[] }) {
  const first = rolls.at(0);
  if (!first) return null;
  const more = rolls.length > 1 ? ` (and ${String(rolls.length - 1)} more)` : "";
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
    </div>
  );
}
