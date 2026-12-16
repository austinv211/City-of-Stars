import { toast } from "sonner";
import { useRollableCharacters } from "@/core/hooks/useRollableCharacters";
import type { Notice } from "@/core/lib/mechanics";
import { draftFromNotice } from "@/core/lib/rollRequestDraft";
import { requestRoll } from "@/core/lib/rollRequestsApi";
import { RequestRollDialog } from "./RequestRollDialog";

/** A roll request started from a trigger notice (R20). */
export function NoticeRollDialog({
  campaignId,
  notice,
  onDone,
}: {
  campaignId: string;
  notice: Notice;
  onDone: () => void;
}) {
  const characters = useRollableCharacters(campaignId);
  return (
    <RequestRollDialog
      open
      onOpenChange={(o) => !o && onDone()}
      characters={characters}
      initial={draftFromNotice(notice.message, notice.character_id ?? "")}
      onSubmit={async (f) => {
        try {
          await requestRoll({ ...f, campaignId });
          onDone();
        } catch (e) {
          toast.error(
            e instanceof Error ? e.message : "That didn't go through. Try again.",
          );
          throw e;
        }
      }}
    />
  );
}
