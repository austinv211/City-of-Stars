import { useState } from "react";
import { Droplets } from "lucide-react";
import {
  Button,
  feedBloodOutcome,
  useFeeds,
  useIsDM,
  type VampireFeed,
} from "@/addons/sdk";
import { FeedDialog } from "./FeedDialog";

/** Opens the feeding flow (R5; decision 0082: on the panel and in fights). */
export function FeedButton({
  campaignId,
  characterId,
}: {
  campaignId: string;
  characterId: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        className="h-11 self-start"
        variant="destructive"
        onClick={() => setOpen(true)}
      >
        <Droplets aria-hidden="true" className="size-4" />
        Feed
      </Button>
      <FeedDialog
        campaignId={campaignId}
        characterId={characterId}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}

function SiredCard({ feed }: { feed: VampireFeed }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const victim = feed.victim_name;
  async function settle(died: boolean) {
    setBusy(true);
    setProblem(null);
    try {
      await feedBloodOutcome(feed.id, died);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }
  return (
    <section
      aria-label={`${victim}: given blood`}
      className="flex flex-col gap-2 border border-destructive/60 p-3"
    >
      <strong className="text-sm">{`${victim}: given blood, dying`}</strong>
      <p className="text-sm text-muted-foreground">
        If they die, they rise as a vampire. A sired character also turns on their third
        failed death save.
      </p>
      <div className="flex gap-2">
        <Button
          className="h-11 flex-1"
          variant="outline"
          disabled={busy}
          onClick={() => void settle(true)}
        >
          They died
        </Button>
        <Button
          className="h-11 flex-1"
          variant="outline"
          disabled={busy}
          onClick={() => void settle(false)}
        >
          They lived
        </Button>
      </div>
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
    </section>
  );
}

/**
 * The DM's word on each victim this vampire gave blood to (R7, decision
 * 0082): they died and rise, or they lived. Players see nothing here.
 */
export function SiredVictims({
  campaignId,
  characterId,
}: {
  campaignId: string;
  characterId: string;
}) {
  const isDM = useIsDM();
  const { feeds } = useFeeds(campaignId);
  if (!isDM) return null;
  const sired = feeds.filter(
    (f) => f.character_id === characterId && f.blood === "given",
  );
  return (
    <>
      {sired.map((f) => (
        <SiredCard key={f.id} feed={f} />
      ))}
    </>
  );
}
