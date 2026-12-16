import { useId, useState } from "react";
import { Button, Input, Label, type Combatant, type Fight } from "@/addons/sdk";
import { SIZE_CHOICES, feedLimit, limitText, victimsIn } from "./feeding";

/** What the player asks to feed on (decision 0083's Feed details). */
export type FeedTarget =
  { participant: string; size?: string } | { name: string; size: string };

function Choice({
  checked,
  label,
  onPick,
  children,
}: {
  checked: boolean;
  /** Its name, when the limit beside it shouldn't be read as part of it. */
  label?: string;
  onPick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      aria-label={label}
      onClick={onPick}
      className={`flex min-h-11 items-center gap-3 border px-3 py-2 text-left ${
        checked ? "border-destructive bg-destructive/10" : "border-border bg-card"
      }`}
    >
      {children}
    </button>
  );
}

function SizePicker({
  size,
  onPick,
}: {
  size: string | null;
  onPick: (s: string) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Size" className="grid grid-cols-3 gap-2">
      {SIZE_CHOICES.map((c) => (
        <Choice
          key={c.size}
          checked={size === c.size}
          label={c.label}
          onPick={() => onPick(c.size)}
        >
          <span className="flex flex-col text-sm">
            <span className="font-semibold">{c.label}</span>
            <span className="text-xs text-muted-foreground">
              {limitText(feedLimit(c.size))}
            </span>
          </span>
        </Choice>
      ))}
    </div>
  );
}

function VictimList({
  victims,
  picked,
  onPick,
}: {
  victims: Combatant[];
  picked: string | null;
  onPick: (id: string) => void;
}) {
  if (victims.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">Nobody in this fight to feed on.</p>
    );
  }
  return (
    <div role="radiogroup" aria-label="Victim" className="flex flex-col gap-2">
      {victims.map((v) => (
        <Choice key={v.id} checked={picked === v.id} onPick={() => onPick(v.id)}>
          <span className="font-semibold">{v.name}</span>
          <span className="ml-auto text-xs text-muted-foreground">
            {v.size ? `${v.size} · ${limitText(feedLimit(v.size))}` : "Size not known"}
          </span>
        </Choice>
      ))}
    </div>
  );
}

/**
 * Who to feed on (R5, decision 0072): a combatant in the running fight, or
 * outside one a name and a size.
 */
export function FeedPicker({
  fight,
  characterId,
  busy,
  askLabel,
  onAsk,
}: {
  fight: Fight | null;
  characterId: string;
  busy: boolean;
  askLabel: string;
  onAsk: (target: FeedTarget) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [name, setName] = useState("");
  const nameId = useId();
  const victims = fight ? victimsIn(fight.combatants, characterId) : [];
  const victim = victims.find((v) => v.id === picked) ?? null;
  const needsSize = !fight || (victim !== null && victim.size === null);

  function target(): FeedTarget | null {
    if (fight) {
      if (!victim) return null;
      if (victim.size) return { participant: victim.id };
      return size ? { participant: victim.id, size } : null;
    }
    const who = name.trim();
    return who && size ? { name: who, size } : null;
  }
  const ready = target();

  return (
    <div className="flex flex-col gap-3">
      {fight ? (
        <>
          <p className="text-sm text-muted-foreground">
            Pick who to feed on. Size sets how deep you can drink.
          </p>
          <VictimList victims={victims} picked={picked} onPick={setPicked} />
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Not in a fight: say who it is and how big. Only your Hunger changes; the DM
            handles the rest.
          </p>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={nameId}>Who</Label>
            <Input
              id={nameId}
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        </>
      )}
      {needsSize && <SizePicker size={size} onPick={setSize} />}
      <Button
        className="h-11"
        variant="destructive"
        disabled={busy || !ready}
        onClick={() => ready && onAsk(ready)}
      >
        {askLabel}
      </Button>
    </div>
  );
}
