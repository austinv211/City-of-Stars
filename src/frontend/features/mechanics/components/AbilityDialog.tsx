import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import { Checkbox } from "@/core/components/ui/checkbox";
import { Input } from "@/core/components/ui/input";
import { Label } from "@/core/components/ui/label";
import { NativeSelect } from "@/core/components/ui/native-select";
import { Textarea } from "@/core/components/ui/textarea";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/core/components/ui/responsive-dialog";
import {
  SLOT_LABELS,
  type Ability,
  type Meter,
  type Slot,
  type Who,
} from "@/core/lib/mechanics";
import { cn } from "@/lib/utils";
import {
  abilityDraft,
  checkAbility,
  type AbilityDraft,
  type AbilityFields,
} from "../lib/drafts";

const WHO: { id: Who; name: string }[] = [
  { id: "approval", name: "Player, DM approves" },
  { id: "player", name: "Player" },
  { id: "dm", name: "DM only" },
];

function Choice({
  checked,
  label,
  onSelect,
}: {
  checked: boolean;
  label: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={cn(
        "min-h-11 border px-3 text-left text-sm",
        checked ? "border-primary bg-primary/10" : "border-border",
      )}
    >
      {label}
    </button>
  );
}

function CostFields({
  d,
  meters,
  set,
}: {
  d: AbilityDraft;
  meters: Meter[];
  set: (p: Partial<AbilityDraft>) => void;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
      <div className="space-y-1.5">
        <Label htmlFor="ability-cost">Costs</Label>
        <NativeSelect
          id="ability-cost"
          value={d.costMeterId}
          onChange={(e) => set({ costMeterId: e.target.value })}
        >
          <option value="">Nothing</option>
          {meters.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ability-amount">Amount</Label>
        <Input
          id="ability-amount"
          inputMode="numeric"
          disabled={!d.costMeterId}
          value={d.costAmount}
          onChange={(e) => set({ costAmount: e.target.value })}
        />
      </div>
    </div>
  );
}

function CharacterFields({
  d,
  characters,
  set,
}: {
  d: AbilityDraft;
  characters: { id: string; name: string }[];
  set: (p: Partial<AbilityDraft>) => void;
}) {
  const toggle = (id: string, on: boolean) =>
    set({
      characterIds: on
        ? [...d.characterIds, id]
        : d.characterIds.filter((x) => x !== id),
    });
  return (
    <div className="space-y-2">
      <p id="ability-characters" className="text-sm font-medium">
        Which characters have it
      </p>
      <div
        role="radiogroup"
        aria-labelledby="ability-characters"
        className="grid gap-2 sm:grid-cols-2"
      >
        <Choice
          checked={d.allCharacters}
          label="Every character"
          onSelect={() => set({ allCharacters: true })}
        />
        <Choice
          checked={!d.allCharacters}
          label="Chosen characters"
          onSelect={() => set({ allCharacters: false })}
        />
      </div>
      {!d.allCharacters && (
        <ul className="space-y-1">
          {characters.map((c) => (
            <li key={c.id} className="flex min-h-11 items-center gap-3">
              <Checkbox
                id={`ability-char-${c.id}`}
                checked={d.characterIds.includes(c.id)}
                onCheckedChange={(v) => toggle(c.id, v === true)}
              />
              <Label htmlFor={`ability-char-${c.id}`}>{c.name}</Label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Create or edit an ability (R4): its cost, who uses it, its slot and characters. */
export function AbilityDialog({
  open,
  onOpenChange,
  ability,
  meters,
  characters,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ability?: Ability;
  meters: Meter[];
  characters: { id: string; name: string }[];
  onSave: (fields: AbilityFields) => Promise<void>;
}) {
  const [d, setD] = useState(() => abilityDraft(ability));
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<AbilityDraft>) => setD((x) => ({ ...x, ...p }));

  async function save() {
    const checked = checkAbility(d);
    if ("error" in checked) {
      setProblem(checked.error);
      return;
    }
    setBusy(true);
    try {
      await onSave(checked.fields);
    } catch {
      setProblem("The ability couldn't be saved. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {ability ? "Edit ability" : "New ability"}
          </ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ability-name">Name</Label>
            <Input
              id="ability-name"
              maxLength={60}
              value={d.name}
              onChange={(e) => set({ name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ability-description">Description (optional)</Label>
            <Textarea
              id="ability-description"
              rows={2}
              maxLength={500}
              value={d.description}
              onChange={(e) => set({ description: e.target.value })}
            />
          </div>
          <CostFields d={d} meters={meters} set={set} />
          <div className="space-y-1.5">
            <p id="ability-who" className="text-sm font-medium">
              Who uses it
            </p>
            <div
              role="radiogroup"
              aria-labelledby="ability-who"
              className="grid gap-2 sm:grid-cols-3"
            >
              {WHO.map((w) => (
                <Choice
                  key={w.id}
                  checked={d.who === w.id}
                  label={w.name}
                  onSelect={() => set({ who: w.id })}
                />
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ability-slot">In an encounter, it uses</Label>
            <NativeSelect
              id="ability-slot"
              value={d.slot}
              onChange={(e) => set({ slot: e.target.value as Slot | "" })}
            >
              <option value="">Nothing</option>
              {Object.entries(SLOT_LABELS).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <CharacterFields d={d} characters={characters} set={set} />
          {problem && (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={busy} onClick={() => void save()}>
            Save ability
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
