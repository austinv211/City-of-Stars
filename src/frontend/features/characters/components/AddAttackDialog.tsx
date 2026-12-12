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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/components/ui/tabs";
import { BLANK_ATTACK, type AttackDraft } from "../lib/attackDraft";
import type { EquipmentEntry } from "../lib/equipmentCatalog";
import { CustomAttackFields } from "./CustomAttackFields";
import { EquipmentSearch } from "./EquipmentSearch";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 2024 weapons to pick from. */
  weapons: readonly EquipmentEntry[];
  onAddWeapon: (weapon: EquipmentEntry) => void;
  saving: boolean;
  onAddAttack: (draft: AttackDraft) => void;
}

/** Add a weapon (to the inventory, decision 0013) or a hand-made attack. */
export function AddAttackDialog({
  open,
  onOpenChange,
  weapons,
  onAddWeapon,
  saving,
  onAddAttack,
}: Props) {
  const [draft, setDraft] = useState<AttackDraft>(BLANK_ATTACK);
  const set = <K extends keyof AttackDraft>(field: K, value: AttackDraft[K]) =>
    setDraft((d) => ({ ...d, [field]: value }));
  const draftFilled = draft.name.trim().length > 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(BLANK_ATTACK);
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Attack</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="weapon">
          <TabsList className="w-full">
            <TabsTrigger value="weapon" className="flex-1 text-xs">
              Weapons
            </TabsTrigger>
            <TabsTrigger value="custom" className="flex-1 text-xs">
              Custom
            </TabsTrigger>
          </TabsList>

          <TabsContent value="weapon" className="space-y-2 pt-3">
            <p className="text-xs text-muted-foreground">
              Picking a weapon adds it to your inventory. Its attack is worked out from
              your scores and stays up to date.
            </p>
            <EquipmentSearch
              catalog={weapons}
              label="Search weapons"
              placeholder="Search weapons (e.g. Dagger, Longsword…)"
              onPick={(w) => {
                onAddWeapon(w);
                onOpenChange(false);
              }}
            />
          </TabsContent>

          <TabsContent value="custom" className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <Label htmlFor="attack-name">Attack Name</Label>
              <Input
                id="attack-name"
                value={draft.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Unarmed Strike, homebrew weapon"
              />
            </div>
            {draftFilled && <CustomAttackFields draft={draft} set={set} />}
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => onAddAttack(draft)}
                disabled={saving || !draftFilled}
              >
                {saving ? "Adding…" : "Add Attack"}
              </Button>
            </DialogFooter>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
