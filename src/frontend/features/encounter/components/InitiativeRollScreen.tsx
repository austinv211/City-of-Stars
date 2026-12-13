import { Button } from "@/core/components/ui/button";
import { Badge } from "@/core/components/ui/badge";
import { Swords, Check, Loader2 } from "lucide-react";
import { useInitiativeRoll } from "../hooks/useInitiativeRoll";
import type { EncounterParticipant } from "../types/encounter.types";
import { cn } from "@/lib/utils";

interface Props {
  encounterId: string;
  campaignId: string;
  participants: EncounterParticipant[];
  ownParticipant: EncounterParticipant;
}

function rollLabel(
  rolled: boolean,
  rolling: boolean,
  loading: boolean,
  modLabel: string,
) {
  if (rolled) return "Rolled!";
  if (rolling) return "Rolling…";
  if (loading) return "Loading your sheet…";
  return `Roll Initiative (d20 ${modLabel})`;
}

export function InitiativeRollScreen({
  encounterId,
  campaignId,
  participants,
  ownParticipant,
}: Props) {
  const { roll, rolling, loading, modLabel, surprised, setSurprised } =
    useInitiativeRoll(encounterId, campaignId, ownParticipant);

  return (
    // shrink-0: <main> is a flex column, and min-h-full alone would let this
    // shrink to the screen's height, centring its overflow off the top --
    // unreachable on a phone held sideways.
    <div className="flex min-h-full shrink-0 flex-col items-center justify-center gap-8 px-6 py-12">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Swords className="h-8 w-8 text-primary" />
        </div>
        <h1 className="text-2xl font-bold">Roll for Initiative</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          The encounter has started. Roll your initiative to join the turn order.
        </p>
      </div>

      <WaitingRoom participants={participants} ownId={ownParticipant.id} />

      {/* Roll button */}
      <div className="flex flex-col items-center gap-2">
        {!ownParticipant.has_rolled_initiative && (
          <label
            htmlFor="initiative-surprised"
            className="flex cursor-pointer select-none items-center gap-2 text-xs text-muted-foreground"
          >
            <input
              id="initiative-surprised"
              type="checkbox"
              checked={surprised}
              onChange={(e) => setSurprised(e.target.checked)}
              className="h-3.5 w-3.5"
            />
            Surprised (roll with disadvantage)
          </label>
        )}
        <Button
          size="lg"
          onClick={() => void roll()}
          disabled={rolling || loading || ownParticipant.has_rolled_initiative}
          className="gap-2 px-8"
        >
          {rolling || loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Swords className="h-4 w-4" />
          )}
          {rollLabel(ownParticipant.has_rolled_initiative, rolling, loading, modLabel)}
        </Button>
        <p className="text-xs text-muted-foreground">
          Initiative bonus: {loading ? "…" : modLabel}
        </p>
      </div>
    </div>
  );
}

/** Who has rolled so far; only players show here. */
function WaitingRoom({
  participants,
  ownId,
}: {
  participants: EncounterParticipant[];
  ownId: string;
}) {
  const playerParticipants = participants.filter((p) => p.is_player);
  return (
    <div className="w-full max-w-sm space-y-2">
      <p className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Players ({playerParticipants.filter((p) => p.has_rolled_initiative).length}/
        {playerParticipants.length} rolled)
      </p>
      {playerParticipants.map((p) => (
        <div
          key={p.id}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm",
            p.has_rolled_initiative ? "bg-success/10" : "bg-muted/30",
          )}
        >
          <div
            className={cn(
              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
              p.has_rolled_initiative ? "bg-success/20" : "bg-muted/60",
            )}
          >
            {p.has_rolled_initiative ? (
              <Check className="h-3.5 w-3.5 text-success" />
            ) : (
              <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
            )}
          </div>
          <span
            className={cn(
              "flex-1 font-medium",
              !p.has_rolled_initiative && "text-muted-foreground",
            )}
          >
            {p.name}
            {p.id === ownId && (
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                (you)
              </span>
            )}
          </span>
          {p.has_rolled_initiative && (
            <Badge variant="secondary" className="text-xs font-bold">
              {p.initiative_score}
            </Badge>
          )}
          {!p.has_rolled_initiative && (
            <span className="text-xs text-muted-foreground">rolling…</span>
          )}
        </div>
      ))}
    </div>
  );
}
