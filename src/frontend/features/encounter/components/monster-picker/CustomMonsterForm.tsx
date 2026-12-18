import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import { Input } from "@/core/components/ui/input";
import { Label } from "@/core/components/ui/label";
import { Textarea } from "@/core/components/ui/textarea";
import type { QuickMonster } from "../../hooks/useMonsterLibrary";

const BLANK: QuickMonster = {
  name: "",
  hp: 10,
  ac: 12,
  default_initiative: 0,
  description: "",
};

function NumberField({
  label,
  value,
  min,
  fallback,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  fallback: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input
        type="number"
        min={min}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value) || fallback)}
        className="text-center"
      />
    </div>
  );
}

/** A quick monster for the library: name, HP, AC, initiative and a description. */
export function CustomMonsterForm({
  saving,
  onSave,
  onCancel,
}: {
  saving: boolean;
  onSave: (monster: QuickMonster) => Promise<void>;
  onCancel: () => void;
}) {
  const [m, setM] = useState<QuickMonster>(BLANK);
  const set = (patch: Partial<QuickMonster>) => setM((x) => ({ ...x, ...patch }));
  return (
    <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        New Custom Monster
      </p>
      <div className="space-y-1.5">
        <Label className="text-xs">Name</Label>
        <Input
          value={m.name}
          onChange={(e) => set({ name: e.target.value })}
          placeholder="Monster name"
        />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <NumberField
          label="HP"
          min={1}
          fallback={1}
          value={m.hp}
          onChange={(hp) => set({ hp })}
        />
        <NumberField
          label="AC"
          min={1}
          fallback={1}
          value={m.ac}
          onChange={(ac) => set({ ac })}
        />
        <NumberField
          label="Init Mod"
          fallback={0}
          value={m.default_initiative}
          onChange={(default_initiative) => set({ default_initiative })}
        />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">Description (optional)</Label>
        <Textarea
          value={m.description}
          onChange={(e) => set({ description: e.target.value })}
          placeholder="Flavor text shown to players…"
          rows={3}
          className="resize-none text-xs"
        />
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() => void onSave(m)}
          disabled={saving || !m.name.trim()}
        >
          {saving ? "Saving…" : "Save to Library"}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
