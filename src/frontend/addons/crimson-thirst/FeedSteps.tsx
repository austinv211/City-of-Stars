import { useState } from "react";
import { Button, RollPrompt, useSaveRoll, type VampireFeed } from "@/addons/sdk";
import { deepTakes, stopDc, stopWithDisadvantage } from "./feeding";

/** The vampire's numbers a step needs. */
export interface Feeder {
  name: string;
  hunger: number;
  hpCurrent: number;
  hpMax: number;
  wisdomSave: number;
}

/** The light feed is done: drink deep, or try to stop (R5, R6, decision 0082). */
export function LightStep({
  feed,
  feeder,
  busy,
  onDeep,
  onTryStop,
}: {
  feed: VampireFeed;
  feeder: Feeder;
  busy: boolean;
  onDeep: () => void;
  onTryStop: () => void;
}) {
  const more = deepTakes(feed.cap, feeder.hunger);
  const victimFalls = feed.participant_id
    ? ` ${feed.victim_name} drops to 0 HP, dying.`
    : "";
  return (
    <div className="flex flex-col gap-3">
      <p
        role="status"
        className="border border-destructive/50 bg-destructive/10 p-3 text-sm"
      >
        {`You feed on ${feed.victim_name}. Hunger −1.`}
      </p>
      <p className="text-sm">{`Drink deep for ${String(more)} more Hunger?${victimFalls}`}</p>
      {feed.frenzied && (
        <p className="text-sm text-destructive">In frenzy you can't stop.</p>
      )}
      <Button className="h-11" variant="destructive" disabled={busy} onClick={onDeep}>
        Drink deep
      </Button>
      {!feed.frenzied && (
        <Button className="h-11" variant="outline" disabled={busy} onClick={onTryStop}>
          Stop (Wisdom save)
        </Button>
      )}
    </div>
  );
}

/**
 * The save to stop (R6): DC 10 + Hunger, with disadvantage below half HP.
 * The roll lands in the roll log; a pass stops, a failure drinks deep.
 */
export function StopSave({
  campaignId,
  encounterId,
  feeder,
  onResult,
}: {
  campaignId: string;
  encounterId: string | null;
  feeder: Feeder;
  onResult: (passed: boolean) => Promise<void>;
}) {
  const saves = useSaveRoll();
  const [answer, setAnswer] = useState<{ total: number; method: string } | null>(null);
  const dc = stopDc(feeder.hunger);
  const disadvantage = stopWithDisadvantage(feeder.hpCurrent, feeder.hpMax);
  const roll = {
    campaignId,
    encounterId,
    characterName: feeder.name,
    label: "Wisdom save to stop feeding",
    modifier: feeder.wisdomSave,
    disadvantage,
  };
  async function settle(total: number, method: string) {
    setAnswer({ total, method });
    await onResult(total >= dc);
  }
  return (
    <RollPrompt
      title="Wisdom save to stop"
      label="Wisdom save"
      message=""
      dc={dc}
      advantage={disadvantage ? "disadvantage" : "normal"}
      plan={{ count: 1, sides: 20, modifier: feeder.wisdomSave }}
      answer={answer}
      onRoll={async () => settle(await saves.roll(roll), "app")}
      onTable={async (face) => settle(await saves.table(roll, face), "table")}
    />
  );
}

/** What a finished feed left, and the blood the vampire may give (R7). */
export function AfterStep({
  feed,
  busy,
  onBlood,
  onAgain,
}: {
  feed: VampireFeed;
  busy: boolean;
  onBlood: () => void;
  onAgain: () => void;
}) {
  const victim = feed.victim_name;
  const canSire =
    feed.status === "deep" && feed.participant_id !== null && feed.blood === null;
  return (
    <div className="flex flex-col gap-3">
      <p
        role="status"
        className="border border-destructive/50 bg-destructive/10 p-3 text-sm"
      >
        {afterText(feed)}
      </p>
      {canSire && (
        <>
          <p className="text-sm">
            {`While ${victim} is dying, you can give them your blood. If they die, they rise as a vampire.`}
          </p>
          <Button className="h-11" variant="outline" disabled={busy} onClick={onBlood}>
            {`Give ${victim} your blood`}
          </Button>
        </>
      )}
      <Button className="h-11" variant="ghost" onClick={onAgain}>
        Feed again
      </Button>
    </div>
  );
}

function afterText(feed: VampireFeed): string {
  const victim = feed.victim_name;
  if (feed.blood === "given") return `If ${victim} dies, they rise as a vampire.`;
  if (feed.blood === "risen") return `${victim} rises as a vampire.`;
  if (feed.blood === "lived") return `${victim} lived. Your blood did nothing.`;
  if (feed.status === "deep") {
    return feed.participant_id
      ? `You drink deep. ${victim} drops to 0 HP, dying.`
      : `You drink deep from ${victim}.`;
  }
  return `You fed on ${victim}.`;
}
