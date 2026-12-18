import { useState } from "react";
import { Hourglass } from "lucide-react";
import { Badge } from "@/core/components/ui/badge";
import { Button } from "@/core/components/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/core/components/ui/responsive-dialog";
import { MeterRow } from "@/core/components/MeterRow";
import { WaitingForDm } from "@/core/components/mechanics/WaitingForDm";
import { meterValue } from "@/core/hooks/useMechanics";
import {
  SLOT_LABELS,
  appliesTo,
  type Ability,
  type AbilityRequest,
  type Meter,
  type MeterValue,
  type Slot,
} from "@/core/lib/mechanics";

interface UseResult {
  status: "applied" | "requested";
}

interface Props {
  characterId: string;
  meters: Meter[];
  abilities: Ability[];
  values: MeterValue[];
  requests: AbilityRequest[];
  /** The character's owner (players) or the DM. */
  canUse: boolean;
  isDM: boolean;
  onUse: (abilityId: string) => Promise<UseResult>;
  onSetValue: (meterId: string, value: number) => Promise<void>;
  /** The player takes back a waiting request (#60). */
  onWithdraw: (requestId: string) => Promise<void>;
}

function AbilityRow({
  ability,
  cost,
  waiting,
  usable,
  onUse,
  onWithdraw,
}: {
  ability: Ability;
  cost: string | null;
  waiting: boolean;
  usable: boolean;
  onUse: () => void;
  /** Present once the waiting request has loaded, so it can be taken back. */
  onWithdraw?: () => Promise<void>;
}) {
  return (
    <li className="flex items-start gap-3 border-t border-border py-3">
      <div className="flex-1 space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{ability.name}</span>
          {cost && <Badge variant="outline">{cost}</Badge>}
          {ability.slot && (
            <Badge variant="secondary">{SLOT_LABELS[ability.slot as Slot]}</Badge>
          )}
        </div>
        {ability.description && (
          <p className="text-sm text-muted-foreground">{ability.description}</p>
        )}
      </div>
      {waiting ? (
        <WaitingForDm label={ability.name} onWithdraw={onWithdraw}>
          <Hourglass aria-hidden="true" className="size-4" />
          Waiting for the DM
        </WaitingForDm>
      ) : (
        usable && (
          <Button
            size="sm"
            variant="outline"
            aria-label={`Use ${ability.name}`}
            onClick={onUse}
          >
            Use
          </Button>
        )
      )}
    </li>
  );
}

function UseDialog({
  ability,
  preview,
  isDM,
  onClose,
  onConfirm,
}: {
  ability: Ability;
  preview: string | null;
  isDM: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const asks = !isDM && ability.who === "approval";
  async function confirm() {
    setBusy(true);
    setProblem(null);
    try {
      await onConfirm();
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "That didn't go through. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <ResponsiveDialog open onOpenChange={(o) => !o && onClose()}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{ability.name}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {asks ? "The DM approves it first." : "It happens now."}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-2 text-sm">
          {ability.description && <p>{ability.description}</p>}
          {preview && <p className="font-medium tabular-nums">{preview}</p>}
          {problem && (
            <p role="alert" className="text-destructive">
              {problem}
            </p>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={busy} onClick={() => void confirm()}>
            {isDM ? "Use now" : asks ? "Ask the DM" : "Use"}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/**
 * A character's campaign mechanics on the sheet (R3, R7): their meters and
 * the abilities they can use. Nothing shows when the campaign defines none
 * for them (R11).
 */
export function CharacterMechanics(p: Props) {
  const [using, setUsing] = useState<Ability | null>(null);
  // A request just sent shows as waiting until the next load, which then
  // carries it (or its answer) from the database.
  const [asked, setAsked] = useState<{ abilityId: string; during: AbilityRequest[] }[]>(
    [],
  );
  // A meter or ability for chosen characters shows only on theirs (0077).
  const mine = p.meters.filter(
    (m) => m.enabled && m.scope === "character" && appliesTo(m, p.characterId),
  );
  // One that takes a form, heals or has an effect is drawn by its add-on
  // (decisions 0060, 0078, 0083).
  const abilities = p.abilities.filter(
    (a) =>
      a.enabled &&
      !a.transforms &&
      !a.heals &&
      !a.effect &&
      appliesTo(a, p.characterId),
  );
  if (mine.length === 0 && abilities.length === 0) return null;

  const valueOf = (m: Meter) => meterValue(p.values, m, p.characterId);
  const costMeter = (a: Ability) =>
    a.cost_amount > 0 ? p.meters.find((m) => m.id === a.cost_meter_id) : undefined;
  const preview = (a: Ability) => {
    const m = costMeter(a);
    if (!m) return null;
    const now = valueOf(m).value;
    return `${m.name} ${String(now)} → ${String(Math.min(m.max_value, now + a.cost_amount))}`;
  };
  const openFor = (a: Ability) =>
    p.requests.find((r) => r.ability_id === a.id && r.character_id === p.characterId);
  const waiting = (a: Ability) =>
    asked.some((x) => x.abilityId === a.id && x.during === p.requests) || !!openFor(a);
  const withdrawFor = (a: Ability) => {
    const request = p.canUse ? openFor(a) : undefined;
    return request ? () => p.onWithdraw(request.id) : undefined;
  };

  async function confirm(a: Ability) {
    const r = await p.onUse(a.id);
    if (r.status === "requested") {
      setAsked((x) => [...x, { abilityId: a.id, during: p.requests }]);
    }
    setUsing(null);
  }

  return (
    <section aria-labelledby="mechanics-heading" className="space-y-4">
      <h2 id="mechanics-heading" className="text-lg font-semibold">
        Campaign
      </h2>
      {mine.length > 0 && (
        <ul className="space-y-4">
          {mine.map((m) => (
            <MeterRow
              key={m.id}
              meter={m}
              value={valueOf(m).value}
              notes={valueOf(m).notes}
              isDM={p.isDM}
              onSet={(v) => void p.onSetValue(m.id, v)}
            />
          ))}
        </ul>
      )}
      {abilities.length > 0 && (
        <ul>
          {abilities.map((a) => {
            const m = costMeter(a);
            return (
              <AbilityRow
                key={a.id}
                ability={a}
                cost={m ? `+${String(a.cost_amount)} ${m.name}` : null}
                waiting={!p.isDM && waiting(a)}
                usable={p.isDM || (p.canUse && a.who !== "dm")}
                onUse={() => setUsing(a)}
                onWithdraw={withdrawFor(a)}
              />
            );
          })}
        </ul>
      )}
      {using && (
        <UseDialog
          ability={using}
          preview={preview(using)}
          isDM={p.isDM}
          onClose={() => setUsing(null)}
          onConfirm={() => confirm(using)}
        />
      )}
    </section>
  );
}
