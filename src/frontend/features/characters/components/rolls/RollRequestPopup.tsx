import { useEffect, useState } from "react";
import { Dices } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/core/components/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/core/components/ui/responsive-dialog";
import { useAuth } from "@/core/context/AuthContext";
import { useCampaign } from "@/core/context/CampaignContext";
import {
  ownTargets,
  useRollRequests,
  type OpenRollRequest,
} from "@/core/hooks/useRollRequests";
import { useAskedRollRequest } from "@/core/lib/rollPopup";
import { rollLabel, type Advantage } from "@/core/lib/rollRequests";
import { answerRollRequest } from "@/core/lib/rollRequestsApi";
// The dice system is app-wide but lives in the encounter feature (see QuickRolls).
import { useDice } from "@/features/encounter/context/DiceContext";
import { useCharacterChecks } from "../../hooks/useCharacterChecks";
import { answerPlan } from "../../lib/rollAnswer";
import { RollPrompt } from "../sheet/RollPrompt";

interface Item {
  r: OpenRollRequest;
  t: OpenRollRequest["targets"][number];
}

/** How long an answer's result stays before the next roll or closing. */
const RESULT_MS = 2200;

const failed = (e: unknown) =>
  toast.error(e instanceof Error ? e.message : "That didn't go through. Try again.");

const nameOf = (i: Item) => i.t.characterName ?? "Your character";

/**
 * The DM's roll requests, answered in a pop-up on any page (decision 0091):
 * it opens on its own for each waiting roll, oldest first. Later sets the
 * rolls aside behind a banner until answered; a new request opens it again.
 */
export function RollRequestPopup() {
  const { campaign } = useCampaign();
  const { user } = useAuth();
  // The user's own characters' rolls, a DM who plays included (0093).
  const items: Item[] = ownTargets(useRollRequests(campaign?.id), user?.id);
  const waiting = items.filter((i) => i.t.status === "waiting");

  const [aside, setAside] = useState<readonly string[]>([]);
  const [done, setDone] = useState<readonly string[]>([]);
  const [pinned, setPinned] = useState<string | null>(null);
  const [handledAsk, setHandledAsk] = useState<number | null>(null);

  // The badge asked for one: bring it back from aside and show it.
  const asked = useAskedRollRequest();
  if (asked && asked.at !== handledAsk) {
    setHandledAsk(asked.at);
    setAside((a) => a.filter((id) => id !== asked.targetId));
    setPinned(asked.targetId);
  }

  const open = (i: Item) => !aside.includes(i.t.id) && !done.includes(i.t.id);
  // Keep showing the roll on screen until its result has been seen.
  const held = items.find((i) => i.t.id === pinned && open(i));
  const shown = held ?? waiting.find(open);
  if (shown && shown.t.id !== pinned) setPinned(shown.t.id);
  // The roll just answered, by id: a re-render mustn't restart its timer.
  const answeredId = shown?.t.status === "answered" ? shown.t.id : null;
  const answered = answeredId !== null;

  useEffect(() => {
    if (answeredId === null) return;
    const t = setTimeout(() => {
      setDone((d) => [...d, answeredId]);
    }, RESULT_MS);
    return () => {
      clearTimeout(t);
    };
  }, [answeredId]);

  const later = () => {
    if (answeredId !== null) setDone((d) => [...d, answeredId]);
    else setAside((a) => [...a, ...waiting.map((i) => i.t.id)]);
  };
  const setAsideRolls = waiting.filter((i) => aside.includes(i.t.id));

  return (
    <>
      <WaitingBanner
        rolls={setAsideRolls}
        onAnswer={() => {
          setAside([]);
          setPinned(setAsideRolls[0]?.t.id ?? null);
        }}
      />
      {shown && (
        <ResponsiveDialog open onOpenChange={(o) => !o && later()}>
          <ResponsiveDialogContent>
            <ResponsiveDialogHeader>
              <ResponsiveDialogTitle>{`Roll for ${nameOf(shown)}`}</ResponsiveDialogTitle>
            </ResponsiveDialogHeader>
            <ResponsiveDialogBody>
              <RollRequestAnswer key={shown.t.id} item={shown} />
            </ResponsiveDialogBody>
            {!answered && (
              <ResponsiveDialogFooter>
                <Button variant="ghost" className="min-h-11" onClick={later}>
                  Later
                </Button>
              </ResponsiveDialogFooter>
            )}
          </ResponsiveDialogContent>
        </ResponsiveDialog>
      )}
    </>
  );
}

/** One request, rolled with the character's own modifiers (R21, R22). */
function RollRequestAnswer({ item }: { item: Item }) {
  const { r, t } = item;
  const checks = useCharacterChecks(t.character_id);
  const { rollPool } = useDice();
  if (!checks) {
    return (
      <p className="text-sm text-muted-foreground">{`Getting ${nameOf(item)}'s numbers…`}</p>
    );
  }
  const plan = answerPlan(r, checks);
  const label = rollLabel(r);
  return (
    <RollPrompt
      label={label}
      message={r.message}
      dc={r.dc}
      advantage={r.advantage as Advantage}
      plan={plan}
      answer={
        t.status === "answered" && t.total !== null
          ? { total: t.total, method: t.method ?? "app" }
          : null
      }
      onRoll={async () => {
        try {
          const total = await rollPool({
            campaignId: r.campaign_id,
            encounterId: r.encounter_id,
            characterName: nameOf(item),
            pool: [{ sides: plan.sides, count: plan.count }],
            modifier: plan.modifier,
            advantage: r.advantage === "advantage",
            disadvantage: r.advantage === "disadvantage",
            rollType: label,
            record: false,
          });
          await answerRollRequest(t.id, total - plan.modifier, plan.modifier, "app");
        } catch (e) {
          failed(e);
        }
      }}
      onTable={async (face) => {
        try {
          await answerRollRequest(t.id, face, plan.modifier, "table");
        } catch (e) {
          failed(e);
        }
      }}
    />
  );
}

/** A line on every page while rolls set aside still wait (decision 0091). */
function WaitingBanner({ rolls, onAnswer }: { rolls: Item[]; onAnswer: () => void }) {
  const first = rolls.at(0);
  if (!first) return null;
  const more = rolls.length > 1 ? ` (and ${String(rolls.length - 1)} more)` : "";
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-primary/10 px-4 py-2 text-sm"
    >
      <Dices className="size-4 text-primary" aria-hidden />
      <span className="flex-1">
        {`The DM is waiting on ${nameOf(first)}'s ${rollLabel(first.r)}${more}.`}
      </span>
      <Button
        variant="ghost"
        size="sm"
        className="min-h-11 font-medium text-primary"
        onClick={onAnswer}
      >
        Answer
      </Button>
    </div>
  );
}
