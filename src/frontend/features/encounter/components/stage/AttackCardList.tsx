import { Separator } from "@/core/components/ui/separator";
import { useSpellSlots } from "@/features/characters/hooks/useSpellSlots";
import { transformed } from "@/features/characters/lib/shapeShift";
import type {
  CharacterAttack,
  CharacterSpell,
  CharacterSpellSlot,
} from "@/features/characters/types/character.types";
import { useDamageSpells, useSpellDescriptions } from "../../hooks/useCombatantSpells";
import { AttackCard } from "./AttackCard";
import { AttackOutcome } from "./AttackOutcome";
import { useAttackOutcome } from "./useAttackOutcome";
import { SpellSlotCast } from "./SpellSlotCast";
import { dice, parseDamageDice, sign } from "./combatantStats";
import type { CombatantView } from "./combatantView";

/** Weapon attacks and damaging spells, each as an AttackCard. */
export function AttackCardList({
  view,
  attacks,
}: {
  view: CombatantView;
  attacks: CharacterAttack[];
}) {
  const { participant, character } = view;
  const damageSpells = useDamageSpells(participant.character_id);
  // Custom notes win; otherwise spell attacks read the parsed SRD description.
  const spellDesc = useSpellDescriptions(
    attacks.filter((a) => a.is_spell).map((a) => a.name),
  );
  // One slots subscription for the whole list, shared by every leveled spell's
  // cast control. NPCs (no character) yield no slots.
  const { slots, expend } = useSpellSlots(
    participant.character_id ?? "",
    character?.class ?? "",
    character?.level ?? 1,
    character?.subclass ?? null,
  );

  if (attacks.length === 0 && damageSpells.length === 0) return null;

  return (
    <>
      <div>
        <p className="mb-2 text-xs font-semibold text-muted-foreground">Attacks</p>
        <div className="space-y-2">
          {attacks.map((atk) => (
            <WeaponAttack
              key={atk.id}
              atk={atk}
              view={view}
              description={
                orNull(atk.notes) ?? spellDesc.get(atk.name.toLowerCase()) ?? null
              }
            />
          ))}
          {damageSpells.map((spell) => (
            <DamageSpell
              key={spell.id}
              spell={spell}
              view={view}
              slots={slots}
              onExpend={(lvl) => void expend(lvl)}
            />
          ))}
        </div>
      </div>
      <Separator />
    </>
  );
}

function WeaponAttack({
  atk,
  view,
  description,
}: {
  atk: CharacterAttack;
  view: CombatantView;
  description: string | null;
}) {
  const { rolls, stats, locked } = view;
  const outcome = useAttackOutcome(view.target);
  const { attackMod, damageMod, diceCount } = stats.attackRoll(atk);
  const toHit = attackMod + stats.exhaustPenalty;
  const baseDice = dice(diceCount, atk.dice_sides);
  // Off-hand and Cleave deal weapon dice without the positive ability
  // modifier (a negative modifier still applies, per 2024).
  const noPosMod = Math.min(0, damageMod);
  const versatile = atk.versatile_sides;
  const source = { type: atk.is_spell ? "spell" : "weapon", name: atk.name } as const;
  const damage =
    (diceExpr: string, sides: number, mod: number, label: string, crit = false) =>
    () => {
      outcome.deal(
        rolls.doRoll(diceExpr, sides, mod, `${atk.name} ${label}`, {
          kind: "damage",
          source,
          crit,
        }),
        crit,
      );
    };

  return (
    <AttackCard
      name={atk.name}
      typeLabel={atk.is_spell ? "Spell" : atk.is_ranged ? "Ranged" : "Melee"}
      damageType={atk.damage_type}
      description={description}
      about={{ kind: "ability", source, actorId: view.participant.id }}
      attackMod={toHit}
      damageLabel={`${baseDice}${damageMod ? sign(damageMod) : ""}`}
      disabled={locked}
      adjust={stats.condEffects.attackAdjust}
      mastery={atk.mastery}
      versatileLabel={versatile ? `d${String(versatile)}` : undefined}
      onAttack={() => {
        outcome.aim(
          rolls.rollD20(toHit, `${atk.name} Attack`, stats.attackOpts, {
            kind: "attack",
            source,
          }),
          toHit,
        );
      }}
      onDamage={damage(baseDice, atk.dice_sides, damageMod, "Dmg")}
      onCritDamage={damage(
        dice(diceCount * 2, atk.dice_sides),
        atk.dice_sides,
        damageMod,
        "Crit",
        true,
      )}
      onVersatileDamage={
        versatile
          ? damage(dice(diceCount, versatile), versatile, damageMod, "2H Dmg")
          : undefined
      }
      onOffhandDamage={
        atk.is_light && !atk.is_spell
          ? damage(baseDice, atk.dice_sides, noPosMod, "Off-hand Dmg")
          : undefined
      }
      onCleaveDamage={
        atk.mastery === "Cleave"
          ? damage(baseDice, atk.dice_sides, noPosMod, "Cleave Dmg")
          : undefined
      }
      outcome={
        <AttackOutcome
          outcome={outcome}
          damageType={atk.damage_type}
          onApplyDamage={view.onApplyDamage}
        />
      }
    />
  );
}

function DamageSpell({
  spell,
  view,
  slots,
  onExpend,
}: {
  spell: CharacterSpell;
  view: CombatantView;
  slots: CharacterSpellSlot[];
  onExpend: (level: number) => void;
}) {
  const { participant, character, rolls, stats, locked } = view;
  const outcome = useAttackOutcome(view.target);
  const source = { type: "spell", name: spell.name } as const;
  const { count, sides, mod } = parseDamageDice(spell.damage_dice ?? "");
  // Cantrips (level 0) scale their dice with character level.
  const dmgCount = spell.level === 0 && character ? count * stats.cantripMult : count;
  const toHit = stats.spellAtkMod + stats.exhaustPenalty;

  return (
    <AttackCard
      name={spell.name}
      typeLabel={spell.level === 0 ? "Cantrip" : "Spell"}
      damageType={spell.damage_type ?? ""}
      description={orNull(spell.description)}
      about={{ kind: "ability", source, actorId: view.participant.id }}
      attackMod={spell.attack_type ? toHit : null}
      damageLabel={`${dice(dmgCount, sides)}${mod ? sign(mod) : ""}`}
      disabled={locked}
      adjust={stats.condEffects.attackAdjust}
      onAttack={() => {
        outcome.aim(
          rolls.rollD20(toHit, `${spell.name} Attack`, stats.attackOpts, {
            kind: "attack",
            source,
          }),
          toHit,
        );
      }}
      onDamage={() => {
        outcome.deal(
          rolls.doRoll(dice(dmgCount, sides), sides, mod, `${spell.name} Dmg`, {
            kind: "damage",
            source,
          }),
          false,
        );
      }}
      onCritDamage={() => {
        outcome.deal(
          rolls.doRoll(dice(dmgCount * 2, sides), sides, mod, `${spell.name} Crit`, {
            kind: "damage",
            source,
            crit: true,
          }),
          true,
        );
      }}
      castControl={
        participant.is_player && transformed(view.character) ? (
          <p className="text-[10px] text-muted-foreground">
            Can&apos;t cast spells in{" "}
            {transformed(view.character)?.kind === "ultimate"
              ? "an ultimate form"
              : "Wild Shape"}
            .
          </p>
        ) : participant.is_player && spell.level > 0 ? (
          <SpellSlotCast
            minLevel={spell.level}
            slots={slots}
            disabled={locked}
            onExpend={onExpend}
          />
        ) : undefined
      }
      outcome={
        <AttackOutcome
          outcome={outcome}
          damageType={spell.damage_type ?? ""}
          onApplyDamage={view.onApplyDamage}
        />
      }
    />
  );
}

/** Empty text counts as none. */
function orNull(text: string | null | undefined): string | null {
  return text === "" || text === undefined ? null : text;
}
