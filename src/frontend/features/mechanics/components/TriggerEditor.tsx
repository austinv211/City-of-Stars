import { Fragment, useState } from "react";
import { Button } from "@/core/components/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/core/components/ui/responsive-dialog";
import type { Ability, Meter, Trigger } from "@/core/lib/mechanics";
import { cn } from "@/lib/utils";
import { triggerSentence, type SentencePart } from "../lib/triggerSentence";
import { checkTrigger, type TriggerFields } from "../lib/triggerDraft";
import {
  EffectFields,
  EventFields,
  TargetFields,
  type SetTrigger,
} from "./TriggerFields";

type Part = NonNullable<SentencePart["part"]>;

/**
 * Edit a trigger as a sentence (R5, decision 0039): "When <event>,
 * <effect> <target>." The DM taps a part to change it.
 */
export function TriggerEditor({
  open,
  onOpenChange,
  trigger,
  meters,
  abilities,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: Trigger;
  meters: Meter[];
  abilities: Ability[];
  onSave: (fields: TriggerFields) => Promise<void>;
}) {
  const [t, setT] = useState(trigger);
  const [editing, setEditing] = useState<Part | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const set: SetTrigger = (p) => setT((x) => ({ ...x, ...p }));
  const names = {
    meter: (id: string | null) => meters.find((m) => m.id === id)?.name ?? "a meter",
    ability: (id: string | null) =>
      abilities.find((a) => a.id === id)?.name ?? "an ability",
  };
  const checked = checkTrigger(t);
  const parts = triggerSentence(t, names);
  const open_ = (p: Part) =>
    setEditing(p === "target" && t.effect === "notify" ? "effect" : p);

  async function save() {
    if (!("fields" in checked)) return;
    setBusy(true);
    try {
      await onSave(checked.fields);
    } catch {
      setProblem("The trigger couldn't be saved. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Trigger</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-4">
          <div role="group" aria-label="Trigger" className="text-lg leading-relaxed">
            {parts.map(({ text, part }, i) => (
              <Fragment key={i}>
                {i > 0 && " "}
                {part ? (
                  <button
                    type="button"
                    onClick={() => open_(part)}
                    className={cn(
                      "border-b-2 border-dashed px-0.5 font-medium",
                      editing === part
                        ? "border-primary text-primary"
                        : "border-secondary text-secondary",
                    )}
                  >
                    {text}
                  </button>
                ) : (
                  text
                )}
              </Fragment>
            ))}
          </div>
          {editing === "event" && (
            <EventFields t={t} set={set} meters={meters} abilities={abilities} />
          )}
          {editing === "effect" && <EffectFields t={t} set={set} />}
          {editing === "target" && <TargetFields t={t} set={set} meters={meters} />}
          {"error" in checked && editing === null && (
            <p className="text-sm text-muted-foreground">{checked.error}</p>
          )}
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
          <Button disabled={busy || !("fields" in checked)} onClick={() => void save()}>
            Save trigger
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
