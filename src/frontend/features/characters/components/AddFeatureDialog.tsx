import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog";
import { Input } from "@/core/components/ui/input";
import { Label } from "@/core/components/ui/label";
import { Textarea } from "@/core/components/ui/textarea";
import type { NewFeature } from "../hooks/useCharacterFeatures";

const BLANK: NewFeature = { name: "", level_gained: 1, description: "", choice: "" };

/** A hand-added feature, with the notes field custom rows keep (decision 0018). */
export function AddFeatureDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (feature: NewFeature) => Promise<void>;
}) {
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const setOpen = onOpenChange;

  async function add() {
    const name = form.name.trim();
    if (!name) return;
    setSaving(true);
    await onAdd({ ...form, name });
    setSaving(false);
    setOpen(false);
    setForm(BLANK);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Add Feature</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-1">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="feature-name">Name</Label>
              <Input
                id="feature-name"
                value={form.name}

                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Sneak Attack"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="feature-level">Level</Label>
              <Input
                id="feature-level"
                type="number"
                min={1}
                max={20}
                value={form.level_gained}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    level_gained: Math.max(
                      1,
                      Math.min(20, parseInt(e.target.value) || 1),
                    ),
                  }))
                }
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="feature-description">Description</Label>
            <Textarea
              id="feature-description"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Optional"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="feature-notes">Notes</Label>
            <Input
              id="feature-notes"
              value={form.choice}
              onChange={(e) => setForm((f) => ({ ...f, choice: e.target.value }))}
              placeholder="Optional"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => void add()} disabled={saving || !form.name.trim()}>
            {saving ? "Adding…" : "Add"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
