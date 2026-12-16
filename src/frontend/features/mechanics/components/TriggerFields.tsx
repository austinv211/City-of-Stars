/** The fields behind each part of a trigger sentence (R5). */
import type { ReactNode } from "react";
import { Checkbox } from "@/core/components/ui/checkbox";
import { Input } from "@/core/components/ui/input";
import { Label } from "@/core/components/ui/label";
import { NativeSelect } from "@/core/components/ui/native-select";
import { checkDice } from "@/core/lib/diceInput";
import type {
  Ability,
  Meter,
  Trigger,
  TriggerEffect,
  TriggerEvent,
  TriggerTarget,
} from "@/core/lib/mechanics";
import { cn } from "@/lib/utils";

export type SetTrigger = (p: Partial<Trigger>) => void;

const EVENTS: [TriggerEvent, string][] = [
  ["ability_used", "An ability is used"],
  ["meter_reaches", "A meter reaches a value"],
  ["short_rest", "A short rest ends"],
  ["long_rest", "A long rest ends"],
  ["encounter_ended", "An encounter ends"],
];
const EFFECTS: [TriggerEffect, string][] = [
  ["add", "Add"],
  ["subtract", "Subtract"],
  ["reset_min", "Reset to its minimum"],
  ["reset_max", "Reset to its maximum"],
  ["notify", "Tell the DM"],
];

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export function EventFields({
  t,
  set,
  meters,
  abilities,
}: {
  t: Trigger;
  set: SetTrigger;
  meters: Meter[];
  abilities: Ability[];
}) {
  return (
    <div className="space-y-3">
      <Field id="trigger-event" label="When">
        <NativeSelect
          id="trigger-event"
          value={t.event_kind}
          onChange={(e) => set({ event_kind: e.target.value })}
        >
          {EVENTS.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {t.event_kind === "ability_used" && (
        <Field id="trigger-ability" label="Ability">
          <NativeSelect
            id="trigger-ability"
            value={t.event_ability_id ?? ""}
            onChange={(e) => set({ event_ability_id: e.target.value || null })}
          >
            <option value="">Any ability</option>
            {abilities.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      {t.event_kind === "encounter_ended" && (
        <div className="flex items-center gap-2">
          <Checkbox
            id="trigger-condition"
            checked={t.event_condition === "wild_shape"}
            onCheckedChange={(on) =>
              set({ event_condition: on === true ? "wild_shape" : null })
            }
          />
          <Label htmlFor="trigger-condition">Only for a character in Wild Shape</Label>
        </div>
      )}
      {t.event_kind === "meter_reaches" && (
        <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
          <Field id="trigger-event-meter" label="Meter">
            <NativeSelect
              id="trigger-event-meter"
              value={t.event_meter_id ?? ""}
              onChange={(e) => set({ event_meter_id: e.target.value || null })}
            >
              <option value="">Choose a meter</option>
              {meters.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field id="trigger-event-value" label="Reaches">
            <Input
              id="trigger-event-value"
              inputMode="numeric"
              value={t.event_value === null ? "" : String(t.event_value)}
              onChange={(e) =>
                set({
                  event_value: /^-?\d+$/.test(e.target.value)
                    ? Number(e.target.value)
                    : null,
                })
              }
            />
          </Field>
        </div>
      )}
    </div>
  );
}

export function EffectFields({ t, set }: { t: Trigger; set: SetTrigger }) {
  const dice = checkDice(t.amount ?? "");
  return (
    <div className="space-y-3">
      <Field id="trigger-effect" label="Do">
        <NativeSelect
          id="trigger-effect"
          value={t.effect}
          onChange={(e) => set({ effect: e.target.value })}
        >
          {EFFECTS.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {(t.effect === "add" || t.effect === "subtract") && (
        <Field id="trigger-amount" label="Amount">
          <Input
            id="trigger-amount"
            value={t.amount ?? ""}
            onChange={(e) => set({ amount: e.target.value })}
          />
          <p
            aria-live="polite"
            className={cn(
              "text-xs",
              dice.ok ? "text-muted-foreground" : "text-destructive",
            )}
          >
            {dice.label}
          </p>
        </Field>
      )}
      {t.effect === "notify" && (
        <Field id="trigger-message" label="Message">
          <Input
            id="trigger-message"
            maxLength={120}
            value={t.message ?? ""}
            onChange={(e) => set({ message: e.target.value })}
          />
          <p className="text-right text-xs tabular-nums text-muted-foreground">
            {(t.message ?? "").length} / 120
          </p>
        </Field>
      )}
    </div>
  );
}

export function TargetFields({
  t,
  set,
  meters,
}: {
  t: Trigger;
  set: SetTrigger;
  meters: Meter[];
}) {
  const meter = meters.find((m) => m.id === t.target_meter_id);
  const pick = (id: string) => {
    const m = meters.find((x) => x.id === id);
    const target: TriggerTarget =
      m?.scope === "party"
        ? "party"
        : t.target === "party"
          ? "same"
          : (t.target as TriggerTarget);
    set({ target_meter_id: id || null, target });
  };
  return (
    <div className="space-y-3">
      <Field id="trigger-target-meter" label="Change">
        <NativeSelect
          id="trigger-target-meter"
          value={t.target_meter_id ?? ""}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">Choose a meter</option>
          {meters.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {meter?.scope === "character" && (
        <Field id="trigger-whose" label="Whose">
          <NativeSelect
            id="trigger-whose"
            value={t.target}
            onChange={(e) => set({ target: e.target.value })}
          >
            <option value="same">Theirs</option>
            <option value="all">Every character's</option>
          </NativeSelect>
        </Field>
      )}
    </div>
  );
}
