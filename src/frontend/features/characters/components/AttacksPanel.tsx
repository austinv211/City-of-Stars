import { useState } from "react";
import { Plus, Swords, Trash2 } from "lucide-react";
import { Badge } from "@/core/components/ui/badge";
import { Button } from "@/core/components/ui/button";
import { resolveSpellcastingAbility } from "../data/dnd2024.constants";
import { cantripAttacks, type Caster } from "../lib/cantripAttacks";
import type { EquipmentEntry } from "../lib/equipmentCatalog";
import {
  abilityModifier,
  deriveStats,
  finalAbilityScores,
  type CharacterAttack,
  type CharacterSpell,
  type CharacterWithScores,
} from "../types/character.types";
import { useAttackActions } from "../hooks/useAttackActions";
import { AddAttackDialog } from "./AddAttackDialog";
import { CantripAttackRows } from "./CantripAttackRows";
import { MasteryBadge } from "./MasteryBadge";

interface Props {
  characterId: string;
  character?: CharacterWithScores;
  /** Stored attacks plus a live row per carried weapon (decision 0013). */
  attacks: CharacterAttack[];
  /** Known spells; damage cantrips among them show here (decision 0005). */
  spells?: CharacterSpell[];
  isOwn: boolean;
  onRefresh: () => void;
  /** 2024 equipment; the weapon picker searches its weapons. */
  catalog: readonly EquipmentEntry[];
  /** Puts a picked weapon in the inventory, where its attack comes from. */
  onAddWeapon: (weapon: EquipmentEntry) => void;
  /** Per-spell ability, damage and range from effect grants (decision 0019). */
  spellEffects?: Pick<Caster, "modFor" | "damageBonus" | "notesFor">;
}

const signed = (n: number) => (n >= 0 ? `+${String(n)}` : String(n));
const damageText = (a: CharacterAttack) =>
  `${String(a.dice_count)}d${String(a.dice_sides)}${signed(a.damage_modifier)} ${a.damage_type}`;

/** Spell attack numbers for the derived cantrip rows. */
function casterOf(character: CharacterWithScores | undefined) {
  const scores = character?.ability_scores;
  if (!character || !scores) return { level: 1, spellMod: 0, proficiencyBonus: 2 };
  const final = finalAbilityScores(
    scores,
    scores.background_bonus_primary,
    scores.background_bonus_secondary,
  );
  const ability = resolveSpellcastingAbility(
    character.class,
    character.spellcasting_ability,
  );
  return {
    level: character.level,
    spellMod: ability ? abilityModifier(final[ability]) : 0,
    proficiencyBonus: deriveStats(final, character.level).proficiencyBonus,
  };
}

function AttackRow({
  attack,
  onDelete,
}: {
  attack: CharacterAttack;
  onDelete?: () => void;
}) {
  return (
    <div
      data-attack
      className="flex items-center gap-2 rounded-md px-3 py-2 hover:bg-muted/50"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{attack.name}</span>
          {attack.derived && (
            <Badge
              variant="outline"
              className="text-xs"
              title="From your inventory; remove it there"
            >
              Carried
            </Badge>
          )}
          {attack.is_spell && (
            <Badge variant="secondary" className="text-xs">
              Spell
            </Badge>
          )}
          {attack.is_ranged && (
            <Badge variant="outline" className="text-xs">
              Ranged
            </Badge>
          )}
          {attack.is_finesse && (
            <Badge variant="outline" className="text-xs">
              Finesse
            </Badge>
          )}
          {attack.is_thrown && (
            <Badge variant="outline" className="text-xs">
              Thrown
            </Badge>
          )}
          {attack.is_light && (
            <Badge variant="outline" className="text-xs">
              Light
            </Badge>
          )}
          {attack.mastery && <MasteryBadge mastery={attack.mastery} />}
          {attack.versatile_sides ? (
            <Badge variant="outline" className="text-xs">
              Versatile d{attack.versatile_sides}
            </Badge>
          ) : null}
        </div>
        <span className="text-xs text-muted-foreground">
          Hit: {signed(attack.attack_modifier)} · {damageText(attack)}
        </span>
      </div>
      {onDelete && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Delete ${attack.name}`}
          className="h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive sm:h-6 sm:w-6"
          onClick={onDelete}
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      )}
    </div>
  );
}

export function AttacksPanel({
  characterId,
  character,
  attacks,
  spells = [],
  isOwn,
  onRefresh,
  catalog,
  onAddWeapon,
  spellEffects,
}: Props) {
  const [open, setOpen] = useState(false);
  const { saving, addAttack, removeAttack } = useAttackActions(characterId, onRefresh);

  const cantrips = cantripAttacks(spells, { ...casterOf(character), ...spellEffects });
  // A stored spell row for a known cantrip is shown as the derived row instead.
  const derived = new Set(cantrips.map((c) => c.name.toLowerCase()));
  const rows = attacks.filter(
    (a) => !(a.is_spell && derived.has(a.name.toLowerCase())),
  );
  const weapons = catalog.filter((e) => e.kind === "weapon");

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Weapons &amp; Damage Cantrips
        </h4>
        {isOwn && (
          <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
            <Plus className="mr-1 h-3 w-3" />
            Add
          </Button>
        )}
      </div>

      {rows.length === 0 && cantrips.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
          <Swords className="h-8 w-8 opacity-40" />
          <p className="text-xs">
            No attacks yet. Weapons in your inventory show here.
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          <CantripAttackRows rows={cantrips} />
          {rows.map((a) => (
            <AttackRow
              key={a.id}
              attack={a}
              onDelete={isOwn && !a.derived ? () => void removeAttack(a.id) : undefined}
            />
          ))}
        </div>
      )}

      <AddAttackDialog
        open={open}
        onOpenChange={setOpen}
        weapons={weapons}
        onAddWeapon={onAddWeapon}
        saving={saving}
        onAddAttack={(draft) => void addAttack(draft).then(() => setOpen(false))}
      />
    </div>
  );
}
