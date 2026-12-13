import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/components/ui/select";

const ABILITIES = ["intelligence", "wisdom", "charisma"];

/** The spellcasting ability (editable by the owner), save DC and attack bonus. */
export function SpellcastingStats({
  spellcastingAbility,
  spellSaveDc,
  spellAttackMod,
  onSetAbility,
}: {
  spellcastingAbility: string | null;
  spellSaveDc: number;
  spellAttackMod: number;
  onSetAbility: (ability: string) => Promise<void>;
}) {
  const [editingAbility, setEditingAbility] = useState(false);
  const [abilitySaving, setAbilitySaving] = useState(false);
  const [abilityDraft, setAbilityDraft] = useState(spellcastingAbility ?? "");

  async function saveAbility() {
    setAbilitySaving(true);
    await onSetAbility(abilityDraft);
    setAbilitySaving(false);
    setEditingAbility(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-4 text-sm">
      <div className="space-y-0.5">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          Spellcasting Ability
        </p>
        {editingAbility ? (
          <div className="flex items-center gap-1.5">
            <Select value={abilityDraft} onValueChange={setAbilityDraft}>
              <SelectTrigger className="h-7 w-32 text-xs">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">None</SelectItem>
                {ABILITIES.map((a) => (
                  <SelectItem key={a} value={a} className="capitalize">
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              className="h-7 text-xs"
              onClick={() => void saveAbility()}
              disabled={abilitySaving}
            >
              Save
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs"
              onClick={() => setEditingAbility(false)}
            >
              ×
            </Button>
          </div>
        ) : (
          <button
            className="font-medium capitalize hover:underline"
            onClick={() => {
              setAbilityDraft(spellcastingAbility ?? "");
              setEditingAbility(true);
            }}
          >
            {spellcastingAbility ?? (
              <span className="text-xs italic text-muted-foreground">Set ability</span>
            )}
          </button>
        )}
      </div>
      {spellcastingAbility && (
        <>
          <div className="space-y-0.5">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Spell Save DC
            </p>
            <p className="text-lg font-bold">{spellSaveDc}</p>
          </div>
          <div className="space-y-0.5">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Spell Attack
            </p>
            <p className="text-lg font-bold">
              {spellAttackMod >= 0 ? `+${String(spellAttackMod)}` : spellAttackMod}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
