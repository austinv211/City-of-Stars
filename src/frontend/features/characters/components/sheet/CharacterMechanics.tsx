import { useState } from "react";
import { Hourglass, Minus, Plus } from "lucide-react";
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
import { MeterSegments } from "@/core/components/MeterSegments";
import { meterValue } from "@/core/hooks/useMechanics";
import {
  SLOT_LABELS,
  type Ability,
  type AbilityRequest,
  type Meter,
  type MeterColor,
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
}

function MeterRow({
  meter,
  value,
  notes,
  isDM,
  onSet,
}: {
  meter: Meter;
  value: number;
  notes: string | null;
  isDM: boolean;
  onSet: (v: number) => void;
}) {
  return (
    <li className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{meter.name}</span>
        <span className="flex items-center gap-1 text-sm tabular-nums text-muted-foreground">
          {isDM && (
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              aria-label={`Lower ${meter.name}`}
              disabled={value <= meter.min_value}
              onClick={() => onSet(value - 1)}
            >
              <Minus className="size-4" />
            </Button>
          )}
          {value} / {meter.max_value}
          {isDM && (
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              aria-label={`Raise ${meter.name}`}
              disabled={value >= meter.max_value}
              onClick={() => onSet(value + 1)}
            >
              <Plus className="size-4" />
            </Button>
          )}
        </span>
      </div>
      <MeterSegments
        label={meter.name}
        value={value}
        min={meter.min_value}
        max={meter.max_value}
        color={meter.color as MeterColor}
      />
      {meter.description && (
        <p className="text-xs text-muted-foreground">{meter.description}</p>
      )}
      {notes && <p className="whitespace-pre-wrap text-sm">{notes}</p>}
    </li>
  );
}

function AbilityRow({
  ability,
  cost,
  waiting,
  usable,
  onUse,
}: {
  ability: Ability;
  cost: string | null;
  waiting: boolean;
  usable: boolean;
  onUse: () => void;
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
        <span className="flex items-center gap-1 text-sm text-secondary">
          <Hourglass aria-hidden="true" className="size-4" />
          Waiting for the DM
        </span>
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
  const [asked, setAsked] = useState<string[]>([]);
  const mine = p.meters.filter((m) => m.enabled && m.scope === "character");
  const abilities = p.abilities.filter(
    (a) => a.enabled && (a.all_characters || a.character_ids.includes(p.characterId)),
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
  const waiting = (a: Ability) =>
    asked.includes(a.id) ||
    p.requests.some((r) => r.ability_id === a.id && r.character_id === p.characterId);

  async function confirm(a: Ability) {
    const r = await p.onUse(a.id);
    if (r.status === "requested") setAsked((x) => [...x, a.id]);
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
