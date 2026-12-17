import { Dices } from "lucide-react";
import { openRollRequest } from "@/core/lib/rollPopup";

export interface WaitingRoll {
  targetId: string;
  characterId: string;
  characterName: string;
  label: string;
}

/**
 * Rolls the DM is waiting on, in the request badge's dialog (R21); each
 * opens the roll pop-up (decision 0091).
 */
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
          <button
            type="button"
            onClick={() => {
              onPick?.();
              openRollRequest(r.targetId);
            }}
            className="flex min-h-11 w-full items-center gap-2 py-3 text-left text-sm hover:text-primary"
          >
            <Dices className="size-4 text-primary" aria-hidden />
            {`${r.characterName}: ${r.label}`}
          </button>
        </li>
      ))}
    </ul>
  );
}
