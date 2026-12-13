import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { Input } from "@/core/components/ui/input";
import { Label } from "@/core/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog";
import type { SpellContent } from "@/lib/ruleset/schema";
import { BLANK_DRAFT, type SpellDraft } from "../../lib/spellDraft";
import { SpellSearch } from "../SpellSearch";

const SPELL_LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

type SetField = <K extends keyof SpellDraft>(field: K, value: SpellDraft[K]) => void;

/** Add a spell from the 2024 SRD (decision 0012) or as a custom entry. */
export function AddSpellDialog({
  open,
  onOpenChange,
  ruleSpells,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ruleSpells: readonly SpellContent[];
  onAdd: (draft: SpellDraft) => Promise<void>;
}) {
  const [draft, setDraft] = useState<SpellDraft>(BLANK_DRAFT);
  const [saving, setSaving] = useState(false);
  const set: SetField = (field, value) => setDraft((d) => ({ ...d, [field]: value }));

  async function saveSpell() {
    if (!draft.name.trim()) return;
    setSaving(true);
    await onAdd(draft);
    setSaving(false);
    onOpenChange(false);
    setDraft(BLANK_DRAFT);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Spell or Cantrip</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="search">
          <TabsList className="w-full">
            <TabsTrigger value="search" className="flex-1">
              <Search className="mr-1.5 h-3 w-3" />
              Search
            </TabsTrigger>
            <TabsTrigger value="custom" className="flex-1">
              Custom
            </TabsTrigger>
          </TabsList>

          <TabsContent value="search" className="mt-3 space-y-3">
            <SpellSearch spells={ruleSpells} onPick={setDraft} />
            {draft.name && <PickedSpell draft={draft} set={set} />}
          </TabsContent>

          <TabsContent value="custom" className="mt-3 space-y-3">
            <CustomSpellForm draft={draft} set={set} />
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => void saveSpell()}
            disabled={saving || !draft.name.trim()}
          >
            {saving ? "Adding…" : "Add Spell"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PickedSpell({ draft, set }: { draft: SpellDraft; set: SetField }) {
  return (
    <div className="space-y-2 rounded-md border bg-muted/20 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Selected: {draft.name}
      </p>
      <div className="grid grid-cols-2 gap-3 text-xs text-muted-foreground">
        <p>Level: {draft.level === 0 ? "Cantrip" : draft.level}</p>
        {draft.school && <p>School: {draft.school}</p>}
        {draft.casting_time && <p>Cast: {draft.casting_time}</p>}
        {draft.range_text && <p>Range: {draft.range_text}</p>}
        {draft.damage_type && <p>Damage: {draft.damage_type}</p>}
        {draft.attack_type && <p>Attack: {draft.attack_type}</p>}
        {draft.damage_dice && (
          <p className="font-medium text-primary">Dice: {draft.damage_dice}</p>
        )}
      </div>
      {draft.level > 0 && (
        <div className="mt-1 flex items-center gap-2">
          <input
            type="checkbox"
            id="is_prepared_search"
            checked={draft.is_prepared}
            onChange={(e) => set("is_prepared", e.target.checked)}
            className="h-4 w-4"
          />
          <Label htmlFor="is_prepared_search" className="text-xs">
            Mark as prepared
          </Label>
        </div>
      )}
    </div>
  );
}

function CustomSpellForm({ draft, set }: { draft: SpellDraft; set: SetField }) {
  return (
    <>
      <TextField
        label="Spell Name"
        field="name"
        placeholder="e.g. Eldritch Blast"
        draft={draft}
        set={set}
      />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Level</Label>
          <Select
            value={String(draft.level)}
            onValueChange={(v) => set("level", Number(v))}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SPELL_LEVELS.map((l) => (
                <SelectItem key={l} value={String(l)}>
                  {l === 0 ? "Cantrip" : `Level ${String(l)}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <TextField
          label="School"
          field="school"
          placeholder="e.g. Evocation"
          draft={draft}
          set={set}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Casting Time"
          field="casting_time"
          placeholder="1 action"
          draft={draft}
          set={set}
        />
        <TextField
          label="Range"
          field="range_text"
          placeholder="60 feet"
          draft={draft}
          set={set}
        />
      </div>

      <TextField
        label="Components"
        field="components"
        placeholder="V, S, M (e.g. V, S)"
        draft={draft}
        set={set}
      />

      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Damage Dice"
          field="damage_dice"
          placeholder="e.g. 1d10, 8d6"
          draft={draft}
          set={set}
        />
        <TextField
          label="Damage Type"
          field="damage_type"
          placeholder="e.g. fire, force"
          draft={draft}
          set={set}
        />
      </div>

      <div className="flex flex-wrap gap-4">
        <label
          htmlFor="spell-concentration"
          className="flex items-center gap-2 text-sm"
        >
          <input
            id="spell-concentration"
            type="checkbox"
            checked={draft.concentration}
            onChange={(e) => set("concentration", e.target.checked)}
            className="h-4 w-4"
          />
          Concentration
        </label>
        <label htmlFor="spell-is-ritual" className="flex items-center gap-2 text-sm">
          <input
            id="spell-is-ritual"
            type="checkbox"
            checked={draft.is_ritual}
            onChange={(e) => set("is_ritual", e.target.checked)}
            className="h-4 w-4"
          />
          Ritual
        </label>
        {draft.level > 0 && (
          <label
            htmlFor="spell-is-prepared"
            className="flex items-center gap-2 text-sm"
          >
            <input
              id="spell-is-prepared"
              type="checkbox"
              checked={draft.is_prepared}
              onChange={(e) => set("is_prepared", e.target.checked)}
              className="h-4 w-4"
            />
            Prepared
          </label>
        )}
      </div>
    </>
  );
}

type TextKey =
  | "name"
  | "school"
  | "casting_time"
  | "range_text"
  | "components"
  | "damage_dice"
  | "damage_type";

function TextField({
  label,
  field,
  placeholder,
  draft,
  set,
}: {
  label: string;
  field: TextKey;
  placeholder: string;
  draft: SpellDraft;
  set: SetField;
}) {
  const id = `spell-${field}`;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={draft[field]}
        onChange={(e) => set(field, e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}
