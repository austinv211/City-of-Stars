import { useState } from "react";
import { Dices } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/core/components/ui/button";
import { useRollRequests } from "@/core/hooks/useRollRequests";
import { useRollableCharacters } from "@/core/hooks/useRollableCharacters";
import { closeRollRequest, requestRoll } from "@/core/lib/rollRequestsApi";
import { RequestRollDialog } from "./RequestRollDialog";
import { RollResults } from "./RollResults";

const failed = (e: unknown) =>
  toast.error(e instanceof Error ? e.message : "That didn't go through. Try again.");

/** The DM asks for rolls and watches the answers arrive (R20, R23). */
export function DmRollRequests({
  campaignId,
  encounterId,
}: {
  campaignId: string;
  encounterId?: string;
}) {
  const [open, setOpen] = useState(false);
  const requests = useRollRequests(campaignId);
  const characters = useRollableCharacters(campaignId);
  const names = Object.fromEntries(characters.map((c) => [c.id, c.name]));

  return (
    <section aria-labelledby="dm-rolls" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="dm-rolls" className="text-lg font-semibold">
          Rolls
        </h2>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => setOpen(true)}
          disabled={characters.length === 0}
        >
          <Dices className="mr-2 size-4" />
          Request a roll
        </Button>
      </div>
      {requests.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {characters.length === 0
            ? "Once players have characters here, you can ask them for a roll."
            : "Ask for a check, a save or any dice; answers show here as they come in."}
        </p>
      ) : (
        <RollResults
          requests={requests}
          names={names}
          onClose={(id, cancel) => void closeRollRequest(id, cancel).catch(failed)}
        />
      )}
      <RequestRollDialog
        open={open}
        onOpenChange={setOpen}
        characters={characters}
        onSubmit={async (f) => {
          try {
            await requestRoll({ ...f, campaignId, encounterId });
            setOpen(false);
          } catch (e) {
            failed(e);
            throw e;
          }
        }}
      />
    </section>
  );
}
