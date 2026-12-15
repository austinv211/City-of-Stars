import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import { Input } from "@/core/components/ui/input";
import { Label } from "@/core/components/ui/label";
import { Textarea } from "@/core/components/ui/textarea";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/core/components/ui/responsive-dialog";
import { MeterSegments } from "@/core/components/MeterSegments";
import type { Meter } from "@/core/lib/mechanics";
import { cn } from "@/lib/utils";
import {
  checkMeter,
  meterDraft,
  METER_COLORS,
  type MeterDraft,
  type MeterFields,
} from "../lib/drafts";

const SCOPES = [
  { id: "character", name: "Each character", detail: "Everyone has their own value" },
  { id: "party", name: "Party", detail: "One value the whole table shares" },
] as const;

function NumberField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (c: MeterDraft["color"]) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-2">
      {METER_COLORS.map((c) => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={value === c.id}
          aria-label={c.name}
          title={c.name}
          onClick={() => onChange(c.id)}
          className={cn(
            "size-11 border-2",
            value === c.id ? "border-foreground" : "border-transparent",
          )}
          style={{ background: `var(--meter-${c.id})` }}
        />
      ))}
    </div>
  );
}

function ScopePicker({
  value,
  onChange,
}: {
  value: MeterDraft["scope"];
  onChange: (s: MeterDraft["scope"]) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Who has it"
      className="grid gap-2 sm:grid-cols-2"
    >
      {SCOPES.map((s) => (
        <button
          key={s.id}
          type="button"
          role="radio"
          aria-checked={value === s.id}
          aria-label={s.name}
          onClick={() => onChange(s.id)}
          className={cn(
            "min-h-14 border p-3 text-left",
            value === s.id ? "border-primary bg-primary/10" : "border-border",
          )}
        >
          <span className="block font-medium">{s.name}</span>
          <span className="block text-xs text-muted-foreground">{s.detail}</span>
        </button>
      ))}
    </div>
  );
}

/** Create or edit a party or character meter (R2), with a live preview. */
export function MeterDialog({
  open,
  onOpenChange,
  meter,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meter?: Meter;
  onSave: (fields: MeterFields) => Promise<void>;
}) {
  const [d, setD] = useState(() => meterDraft(meter));
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<MeterDraft>) => setD((x) => ({ ...x, ...p }));
  const checked = checkMeter(d);

  async function save() {
    if ("error" in checked) {
      setProblem(checked.error);
      return;
    }
    setBusy(true);
    try {
      await onSave(checked.fields);
    } catch {
      setProblem("The meter couldn't be saved. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {meter ? "Edit meter" : "New meter"}
          </ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="meter-name">Name</Label>
            <Input
              id="meter-name"
              value={d.name}
              maxLength={60}
              onChange={(e) => set({ name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="meter-description">Description (optional)</Label>
            <Textarea
              id="meter-description"
              rows={2}
              maxLength={200}
              value={d.description}
              onChange={(e) => set({ description: e.target.value })}
            />
          </div>
          <ScopePicker value={d.scope} onChange={(scope) => set({ scope })} />
          <ColorPicker value={d.color} onChange={(color) => set({ color })} />
          <div className="grid grid-cols-3 gap-3">
            <NumberField
              id="meter-min"
              label="Lowest"
              value={d.min}
              onChange={(min) => set({ min })}
            />
            <NumberField
              id="meter-max"
              label="Highest"
              value={d.max}
              onChange={(max) => set({ max })}
            />
            <NumberField
              id="meter-start"
              label="Starts at"
              value={d.start}
              onChange={(start) => set({ start })}
            />
          </div>
          {"fields" in checked && (
            <MeterSegments
              label="Preview"
              value={checked.fields.start_value}
              min={checked.fields.min_value}
              max={checked.fields.max_value}
              color={d.color}
            />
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
          <Button disabled={busy} onClick={() => void save()}>
            Save meter
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
