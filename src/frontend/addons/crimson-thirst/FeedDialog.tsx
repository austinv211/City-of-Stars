import { useEffect, useState } from "react";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  feedDeep,
  feedStop,
  readFight,
  useAddOnMechanics,
  useCharacterBasics,
  useFeeds,
  useIsDM,
  WaitingForDm,
  type Fight,
  type VampireFeed,
} from "@/addons/sdk";
import { FeedPicker, type FeedTarget } from "./FeedPicker";
import { AfterStep, LightStep, StopSave, type Feeder } from "./FeedSteps";
import { BLOOD, FEED, HUNGER, meta } from "./meta";

/** A feed this recent is still shown when the dialog opens again. */
const RECENT_MS = 60 * 60 * 1000;

interface Props {
  campaignId: string;
  characterId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Feeding, start to end, on one screen (plan crimson-thirst-addon R5–R7,
 * demo 3): pick a victim, wait for the DM, drink deep or try to stop, and
 * offer blood to a dying victim.
 */
export function FeedDialog({ open, onOpenChange, ...ids }: Props) {
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Feed</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>{open && <FeedFlow {...ids} />}</ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/** The feed to show: one under way, else a recent one not set aside. */
function currentFeed(feeds: VampireFeed[], characterId: string, setAside: Set<string>) {
  const latest = feeds.find((f) => f.character_id === characterId);
  if (!latest || setAside.has(latest.id)) return null;
  if (latest.status === "light") return latest;
  return Date.now() - Date.parse(latest.created_at) < RECENT_MS ? latest : null;
}

function useFight(campaignId: string, isDM: boolean) {
  const [fight, setFight] = useState<{ loaded: boolean; fight: Fight | null }>({
    loaded: false,
    fight: null,
  });
  useEffect(() => {
    let live = true;
    void readFight(campaignId, isDM).then((f) => {
      if (live) setFight({ loaded: true, fight: f });
    });
    return () => {
      live = false;
    };
  }, [campaignId, isDM]);
  return fight;
}

/** The vampire's numbers the steps need, live. */
function useFeeder(campaignId: string, characterId: string): Feeder {
  const mech = useAddOnMechanics(campaignId, meta.id);
  const basics = useCharacterBasics(characterId);
  return {
    name: basics?.name ?? "",
    hunger: mech.value(HUNGER, characterId),
    hpCurrent: basics?.hpCurrent ?? 0,
    hpMax: basics?.hpMax ?? 0,
    wisdomSave: basics?.wisdomSave ?? 0,
  };
}

/** Runs one action at a time and keeps what went wrong. */
function useAct() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  async function act(work: () => Promise<unknown>) {
    setBusy(true);
    setProblem(null);
    try {
      await work();
    } catch (e) {
      setProblem(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  return { busy, problem, act };
}

type Act = ReturnType<typeof useAct>;
type Ids = Omit<Props, "open" | "onOpenChange">;

function FeedFlow({ campaignId, characterId }: Ids) {
  const mech = useAddOnMechanics(campaignId, meta.id);
  const { feeds } = useFeeds(campaignId);
  const isDM = useIsDM();
  const fight = useFight(campaignId, isDM);
  const [setAside, setSetAside] = useState<Set<string>>(new Set());
  const runner = useAct();

  const feed = currentFeed(feeds, characterId, setAside);
  const blood = mech.openRequest(BLOOD, characterId);
  const waiting = blood ?? mech.openRequest(FEED, characterId);
  const ids = { campaignId, characterId };
  let step: React.ReactNode;
  if (waiting) {
    step = (
      <Waiting
        details={waiting.details}
        blood={!!blood}
        onWithdraw={
          isDM ? undefined : () => mech.withdraw(blood ? BLOOD : FEED, characterId)
        }
      />
    );
  } else if (feed) {
    step = (
      <FeedUnderWay
        ids={ids}
        feed={feed}
        encounterId={fight.fight?.id ?? null}
        runner={runner}
        onAgain={() => setSetAside(new Set([...setAside, feed.id]))}
      />
    );
  } else if (fight.loaded)
    step = <FeedStart ids={ids} fight={fight.fight} runner={runner} />;
  return (
    <div className="flex flex-col gap-3">
      {step}
      {runner.problem && (
        <p role="alert" className="text-sm text-destructive">
          {runner.problem}
        </p>
      )}
    </div>
  );
}

/** Before a feed: who to feed on, if there is Hunger to feed. */
function FeedStart({
  ids,
  fight,
  runner,
}: {
  ids: Ids;
  fight: Fight | null;
  runner: Act;
}) {
  const isDM = useIsDM();
  const mech = useAddOnMechanics(ids.campaignId, meta.id);
  if (mech.value(HUNGER, ids.characterId) < 1) {
    return (
      <p className="text-sm text-muted-foreground">Hunger is 0: nothing to feed.</p>
    );
  }
  return (
    <FeedPicker
      fight={fight}
      characterId={ids.characterId}
      busy={runner.busy}
      askLabel={isDM ? "Feed" : "Ask the DM to feed"}
      onAsk={(target: FeedTarget) =>
        void runner.act(() => mech.use(FEED, ids.characterId, target))
      }
    />
  );
}

/** A feed the DM approved: deep or stop while light, then what it left. */
function FeedUnderWay({
  ids,
  feed,
  encounterId,
  runner,
  onAgain,
}: {
  ids: Ids;
  feed: VampireFeed;
  encounterId: string | null;
  runner: Act;
  onAgain: () => void;
}) {
  const mech = useAddOnMechanics(ids.campaignId, meta.id);
  const feeder = useFeeder(ids.campaignId, ids.characterId);
  const [stopping, setStopping] = useState(false);
  const { act, busy } = runner;
  if (feed.status !== "light") {
    return (
      <AfterStep
        feed={feed}
        busy={busy}
        onBlood={() =>
          void act(() => mech.use(BLOOD, ids.characterId, { feed: feed.id }))
        }
        onAgain={onAgain}
      />
    );
  }
  if (stopping) {
    return (
      <StopSave
        campaignId={ids.campaignId}
        encounterId={encounterId}
        feeder={feeder}
        onResult={(passed) =>
          act(() => (passed ? feedStop(feed.id) : feedDeep(feed.id)))
        }
      />
    );
  }
  return (
    <LightStep
      feed={feed}
      feeder={feeder}
      busy={busy}
      onDeep={() => void act(() => feedDeep(feed.id))}
      onTryStop={() => setStopping(true)}
    />
  );
}

function Waiting({
  details,
  blood,
  onWithdraw,
}: {
  details: unknown;
  blood: boolean;
  onWithdraw?: () => Promise<void>;
}) {
  const summary = (details as { summary?: unknown } | null)?.summary;
  const what = typeof summary === "string" ? ` ${summary}` : "";
  return (
    <div className="border border-dashed border-border p-3">
      <WaitingForDm label={blood ? "blood" : "Feed"} onWithdraw={onWithdraw}>
        {blood
          ? `Your blood${what}: waiting for the DM.`
          : `Feeding${what}: waiting for the DM.`}
      </WaitingForDm>
    </div>
  );
}
