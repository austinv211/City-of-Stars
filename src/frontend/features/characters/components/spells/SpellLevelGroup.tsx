import { Separator } from "@/core/components/ui/separator";
import type { CharacterSpell, CharacterSpellSlot } from "../../types/character.types";
import { SpellRow } from "./SpellRow";

const ORDINAL = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];

/** One spell level: its slots (tap to expend or recover) and its spells. */
export function SpellLevelGroup({
  lvl,
  spells,
  slots,
  isOwn,
  expend,
  recover,
  isAlways,
  castingNote,
  onDelete,
  onTogglePrepared,
}: {
  lvl: number;
  spells: CharacterSpell[];
  slots: CharacterSpellSlot[];
  isOwn: boolean;
  expend: (spellLevel: number) => Promise<void>;
  recover: (spellLevel: number) => Promise<void>;
  isAlways: (s: CharacterSpell) => boolean;
  castingNote?: (name: string) => string | null;
  onDelete: (id: string) => void;
  onTogglePrepared: (s: CharacterSpell) => void;
}) {
  const slotData = slots.find((s) => s.spell_level === lvl);
  const available = slotData ? slotData.slots_total - slotData.slots_expended : null;
  const total = slotData?.slots_total ?? 0;
  return (
    <div key={lvl} className="space-y-1.5">
      <Separator />
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {ORDINAL[lvl]} Level
        </p>
        {slotData && total > 0 && (
          <div className="flex items-center gap-1">
            {Array.from({ length: total }, (_, i) => {
              const filled = i < (available ?? 0);
              return (
                <button
                  key={i}
                  type="button"
                  title={filled ? "Expend slot" : "Recover slot"}
                  aria-label={`${filled ? "Expend" : "Recover"} a level ${String(lvl)} slot`}
                  onClick={() => {
                    if (isOwn) void (filled ? expend(lvl) : recover(lvl));
                  }}
                  className={`h-3 w-3 rounded-full border transition-colors ${
                    filled
                      ? "border-primary bg-primary"
                      : "border-muted-foreground/40 bg-transparent hover:border-primary"
                  } ${!isOwn ? "cursor-default" : "cursor-pointer"}`}
                />
              );
            })}
            <span className="ml-1 text-xs text-muted-foreground">
              {available}/{total}
            </span>
          </div>
        )}
      </div>
      <div className="space-y-1">
        {spells.map((s) => (
          <SpellRow
            key={s.id}
            spell={s}
            isOwn={isOwn}
            castingNote={castingNote?.(s.name)}
            always={isAlways(s)}
            onDelete={() => onDelete(s.id)}
            onTogglePrepared={() => onTogglePrepared(s)}
          />
        ))}
      </div>
    </div>
  );
}
