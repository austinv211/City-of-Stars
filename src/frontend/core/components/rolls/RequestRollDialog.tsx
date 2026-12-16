import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import { Checkbox } from "@/core/components/ui/checkbox";
import { Input } from "@/core/components/ui/input";
import { Label } from "@/core/components/ui/label";
import { NativeSelect } from "@/core/components/ui/native-select";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/core/components/ui/responsive-dialog";
import { ChoiceButton } from "@/core/components/ChoiceButton";
import { checkDice } from "@/core/lib/diceInput";
import {
  ADVANTAGE,
  KINDS,
  START,
  fields,
  problem,
  title,
  type Draft,
  type RollRequestFields,
} from "@/core/lib/rollRequestDraft";
import {
  ABILITY_NAMES,
  ROLL_SKILLS,
  type Advantage,
  type RollKind,
} from "@/core/lib/rollRequests";
import { cn } from "@/lib/utils";

function Group({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{label}</p>
      <div
        role="radiogroup"
        aria-label={label}
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {options.map((o) => (
          <ChoiceButton
            key={o.id}
            checked={value === o.id}
            label={o.name}
            onSelect={() => onChange(o.id)}
          />
        ))}
      </div>
    </div>
  );
}

function WhatToRoll({ d, set }: { d: Draft; set: (p: Partial<Draft>) => void }) {
  if (d.kind === "check" || d.kind === "save") {
    return (
      <div className="space-y-1.5">
        <Label htmlFor="roll-ability">Ability</Label>
        <NativeSelect
          id="roll-ability"
          value={d.ability}
          onChange={(e) => set({ ability: e.target.value })}
        >
          {ABILITY_NAMES.map((a) => (
            <option key={a} value={a}>
              {title(a)}
            </option>
          ))}
        </NativeSelect>
      </div>
    );
  }
  if (d.kind === "skill") {
    return (
      <div className="space-y-1.5">
        <Label htmlFor="roll-skill">Skill</Label>
        <NativeSelect
          id="roll-skill"
          value={d.skill}
          onChange={(e) => set({ skill: e.target.value })}
        >
          {ROLL_SKILLS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </NativeSelect>
      </div>
    );
  }
  const check = checkDice(d.dice);
  return (
    <div className="space-y-1.5">
      <Label htmlFor="roll-dice">Dice</Label>
      <Input
        id="roll-dice"
        value={d.dice}
        placeholder="1d20+2"
        onChange={(e) => set({ dice: e.target.value })}
      />
      {d.dice.trim() !== "" && (
        <p className="text-sm text-muted-foreground">{check.label}</p>
      )}
    </div>
  );
}

function Who({
  d,
  set,
  characters,
}: {
  d: Draft;
  set: (p: Partial<Draft>) => void;
  characters: { id: string; name: string }[];
}) {
  return (
    <div className="space-y-2">
      <Group
        label="Who rolls"
        options={[
          { id: "all", name: "Everyone" },
          { id: "some", name: "Chosen characters" },
        ]}
        value={d.everyone ? "all" : "some"}
        onChange={(id) => set({ everyone: id === "all" })}
      />
      {!d.everyone && (
        <div className="grid gap-2 sm:grid-cols-2">
          {characters.map((c) => (
            <Label
              key={c.id}
              className="flex min-h-11 items-center gap-2 border border-border px-3"
            >
              <Checkbox
                checked={d.chosen.includes(c.id)}
                onCheckedChange={(on) =>
                  set({
                    chosen: on
                      ? [...d.chosen, c.id]
                      : d.chosen.filter((x) => x !== c.id),
                  })
                }
              />
              {c.name}
            </Label>
          ))}
        </div>
      )}
    </div>
  );
}

function DcFields({ d, set }: { d: Draft; set: (p: Partial<Draft>) => void }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="space-y-1.5">
        <Label htmlFor="roll-dc">DC (optional)</Label>
        <Input
          id="roll-dc"
          inputMode="numeric"
          className="w-24"
          value={d.dc}
          onChange={(e) => set({ dc: e.target.value })}
        />
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={d.showDc}
        onClick={() => set({ showDc: !d.showDc })}
        className={cn(
          "min-h-11 border px-3 text-sm",
          d.showDc
            ? "border-primary bg-primary/10"
            : "border-border text-muted-foreground",
        )}
      >
        Show DC to players
      </button>
    </div>
  );
}

/** The DM asks characters for a roll (R20). */
export function RequestRollDialog({
  open,
  onOpenChange,
  characters,
  onSubmit,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  characters: { id: string; name: string }[];
  onSubmit: (f: RollRequestFields) => Promise<void>;
  /** A head start, such as from a trigger notice. */
  initial?: Partial<Draft>;
}) {
  const [d, setD] = useState<Draft>({ ...START, ...initial });
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const who = d.everyone ? characters.map((c) => c.id) : d.chosen;
  const wrong = problem(d, who);

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Request a roll</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-4">
          <Who d={d} set={set} characters={characters} />
          <Group
            label="What to roll"
            options={KINDS}
            value={d.kind}
            onChange={(id) => set({ kind: id as RollKind })}
          />
          <WhatToRoll d={d} set={set} />
          <DcFields d={d} set={set} />
          <Group
            label="Roll with"
            options={ADVANTAGE}
            value={d.advantage}
            onChange={(id) => set({ advantage: id as Advantage })}
          />
          <div className="space-y-1.5">
            <Label htmlFor="roll-message">Message (optional)</Label>
            <Input
              id="roll-message"
              maxLength={120}
              value={d.message}
              onChange={(e) => set({ message: e.target.value })}
            />
            <p className="text-right text-xs text-muted-foreground">{`${String(d.message.length)} / 120`}</p>
          </div>
          {wrong && <p className="text-sm text-destructive">{wrong}</p>}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={busy || wrong !== null}
            onClick={() => {
              setBusy(true);
              void onSubmit(fields(d, who)).then(
                () => {
                  setBusy(false);
                  setD(START);
                },
                () => setBusy(false),
              );
            }}
          >
            Ask for the roll
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
