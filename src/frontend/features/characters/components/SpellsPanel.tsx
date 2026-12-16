import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import { Plus, Wand2, Zap } from "lucide-react";
import { maxPreparedSpells } from "../data/dnd2024.constants";
import type { SpellContent } from "@/lib/ruleset/schema";
import type { CharacterSpell, CharacterSpellSlot } from "../types/character.types";
import { useSpellActions } from "../hooks/useSpellActions";
import { useWildShapeContext } from "../context/wildShape";
import { AddSpellDialog } from "./spells/AddSpellDialog";
import { SpellcastingStats } from "./spells/SpellcastingStats";
import { SpellLevelGroup } from "./spells/SpellLevelGroup";
import { SpellRow } from "./spells/SpellRow";

interface Props {
  characterId: string;
  characterClass: string;
  level: number;
  spellcastingAbility: string | null;
  spellAttackMod: number;
  spellSaveDc: number;
  spells: CharacterSpell[];
  slots: CharacterSpellSlot[];
  expend: (spellLevel: number) => Promise<void>;
  recover: (spellLevel: number) => Promise<void>;
  isOwn: boolean;
  onRefresh: () => void;
  /** Lower-cased names kept prepared by a rule; they don't count toward the limit. */
  preparedOutsideLimit: Set<string>;
  /** The 2024 SRD spells to search (decision 0012). */
  ruleSpells: readonly SpellContent[];
  /** A spell cast with another ability (decision 0019): "INT · +5 · DC 13". */
  castingNote?: (name: string) => string | null;
}

const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function SpellsPanel({
  characterId,
  characterClass,
  level,
  spellcastingAbility,
  spellAttackMod,
  spellSaveDc,
  spells,
  slots,
  expend,
  recover,
  isOwn,
  onRefresh,
  preparedOutsideLimit,
  ruleSpells,
  castingNote,
}: Props) {
  const [open, setOpen] = useState(false);
  const actions = useSpellActions(characterId, onRefresh);

  const cantrips = spells.filter((s) => s.level === 0);
  const leveled = spells.filter((s) => s.level > 0);
  // Prepared-spell limit (2024): count prepared level-1+ spells against the class table.
  const preparedLimit = maxPreparedSpells(characterClass, level);
  const isAlways = (s: CharacterSpell) =>
    preparedOutsideLimit.has(s.name.toLowerCase());
  const preparedCount = leveled.filter((s) => s.is_prepared && !isAlways(s)).length;
  const preparedByLevel = LEVELS.reduce<Record<number, CharacterSpell[]>>(
    (acc, lvl) => {
      acc[lvl] = leveled.filter((s) => s.level === lvl);
      return acc;
    },
    {},
  );
  const activeLevels = LEVELS.filter((l) => preparedByLevel[l].length > 0);
  // Wild Shape: no spellcasting while in a form (plan wild-forms-addon R1d).
  const shape = useWildShapeContext();

  return (
    <div className="space-y-4">
      <SpellsHeader
        preparedCount={preparedCount}
        preparedLimit={preparedLimit}
        onAdd={isOwn ? () => setOpen(true) : undefined}
      />

      {shape?.change && (
        <p className="border border-primary/40 bg-primary/5 p-2 text-sm">
          Can&apos;t cast spells in{" "}
          {shape.change.kind === "ultimate" ? "an ultimate form" : "Wild Shape"}. Spells
          you were concentrating on keep going.
        </p>
      )}

      {(Boolean(spellcastingAbility) || isOwn) && (
        <SpellcastingStats
          spellcastingAbility={spellcastingAbility}
          spellSaveDc={spellSaveDc}
          spellAttackMod={spellAttackMod}
          onSetAbility={actions.setAbility}
        />
      )}

      {spells.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
          <Wand2 className="h-8 w-8 opacity-40" />
          <p className="text-xs">No spells added yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Cantrips */}
          {cantrips.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Zap className="h-3.5 w-3.5 text-muted-foreground" />
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Cantrips
                </p>
              </div>
              <div className="space-y-1">
                {cantrips.map((s) => (
                  <SpellRow
                    key={s.id}
                    spell={s}
                    isOwn={isOwn}
                    castingNote={castingNote?.(s.name)}
                    onDelete={() => void actions.remove(s.id)}
                    onTogglePrepared={() => void actions.togglePrepared(s)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Leveled spells */}
          {activeLevels.map((lvl) => (
            <SpellLevelGroup
              key={lvl}
              lvl={lvl}
              spells={preparedByLevel[lvl]}
              slots={slots}
              isOwn={isOwn}
              expend={expend}
              recover={recover}
              isAlways={isAlways}
              castingNote={castingNote}
              onDelete={(id) => void actions.remove(id)}
              onTogglePrepared={(sp) => void actions.togglePrepared(sp)}
            />
          ))}
        </div>
      )}

      <AddSpellDialog
        open={open}
        onOpenChange={setOpen}
        ruleSpells={ruleSpells}
        onAdd={actions.add}
      />
    </div>
  );
}

/** The list's title, the prepared count against the class limit, and Add. */
function SpellsHeader({
  preparedCount,
  preparedLimit,
  onAdd,
}: {
  preparedCount: number;
  preparedLimit: number | null;
  onAdd?: () => void;
}) {
  const overPrepared = preparedLimit != null && preparedCount > preparedLimit;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Cantrips &amp; Prepared Spells
      </h4>
      <div className="flex items-center gap-2">
        {preparedLimit != null && (
          <span
            className={`text-xs ${overPrepared ? "font-semibold text-destructive" : "text-muted-foreground"}`}
            title="Prepared level 1+ spells vs your class limit for this level"
          >
            Prepared {preparedCount}/{preparedLimit}
            {overPrepared && " · over limit"}
          </span>
        )}
        {onAdd && (
          <Button variant="ghost" size="sm" onClick={onAdd}>
            <Plus className="mr-1 h-3 w-3" />
            Add
          </Button>
        )}
      </div>
    </div>
  );
}
