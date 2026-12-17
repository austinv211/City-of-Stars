import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/components/ui/card";
import { AbilityScoreBlock } from "../AbilityScoreBlock";
import { DerivedStatsBar } from "../DerivedStatsBar";
import { HPPanel } from "../HPPanel";
import { SkillsPanel } from "../SkillsPanel";
import { QuickRolls } from "../QuickRolls";
import { SheetRollRequests } from "./SheetRollRequests";
import { AttacksPanel } from "../AttacksPanel";
import { SpellsPanel } from "../SpellsPanel";
import { StatusPanel } from "../StatusPanel";
import { checkModifiers } from "../../lib/checkModifiers";
import { addToInventory } from "../../lib/inventoryItems";
import { AcSpeedHints } from "./AcSpeedHints";
import { InventoryCard } from "./InventoryCard";
import { SavingThrowsCard } from "./SavingThrowsCard";
import type { SheetView } from "./useSheetView";

/** The sheet's grouped sections: vitals, abilities, and combat kit. */

export function SheetVitals({ v }: { v: SheetView }) {
  const {
    character,
    n,
    final,
    derived,
    rules,
    writes,
    slotsLongRest,
    concentrationSpells,
    canEdit,
    isOwn,
    isDM,
    onRefreshCharacter,
  } = v;
  const checks = checkModifiers({
    final,
    proficiencyBonus: derived.proficiencyBonus,
    savingThrowProficiencies: character.saving_throw_proficiencies,
    proficiencies: character.proficiencies,
    jackOfAllTrades: n.joat,
    exhaustion: character.exhaustion,
    effects: rules.effects,
  });
  return (
    <>
      {/* ── The DM's roll requests, answered first (R21) ── */}
      {isOwn && <SheetRollRequests character={character} checks={checks} />}

      {/* ── Derived Stats ── */}
      <DerivedStatsBar
        derived={n.derivedDisplay}
        ac={character.ac}
        speed={character.speed}
        level={character.level}
        passivePerception={n.passivePerception}
        passiveInvestigation={n.passiveInvestigation}
        passiveInsight={n.passiveInsight}
        canEdit={canEdit}
        onSaveAC={(v) => writes.saveField({ ac: v })}
        onSaveSpeed={(v) => writes.saveField({ speed: v })}
        onSaveLevel={(v) => writes.saveField({ level: Math.max(1, Math.min(20, v)) })}
      />

      <AcSpeedHints
        character={character}
        canEdit={canEdit}
        armorAC={n.armorAC}
        armorNotProficient={n.armorNotProficient}
        acSug={n.acSug}
        effectiveSpeed={n.effectiveSpeed}
        speedReasons={n.speedReasons}
        onSetAC={(ac) => void writes.saveField({ ac })}
      />

      {/* ── HP & Death Saves ── */}
      <HPPanel
        character={character}
        constitutionScore={final.constitution}
        isOwn={isOwn}
        isDM={isDM}
        canEdit={canEdit}
        onSlotsLongRest={slotsLongRest}
        onSlotsShortRest={
          character.class.toLowerCase() === "warlock" ? slotsLongRest : undefined
        }
        onRefresh={onRefreshCharacter}
      />

      {/* ── Status & Conditions ── */}
      <StatusPanel
        character={character}
        canEdit={canEdit}
        concentrationSpells={concentrationSpells}
        onRefresh={onRefreshCharacter}
      />

      {/* ── Quick Rolls: the owner's checks and saves, out of combat ── */}
      {isOwn && (
        <QuickRolls
          characterName={character.name}
          campaignId={character.campaign_id}
          checks={checks}
        />
      )}
    </>
  );
}

/** Ability Scores, then `beforeSkills` (add-on panels), Skills and saving throws. */
export function SheetAbilities({ v, beforeSkills }: { v: SheetView; beforeSkills?: ReactNode }) {
  const { character, n, final, derived, rules, writes, canEdit, onRefreshCharacter } =
    v;
  return (
    <>
      {/* ── Ability Scores ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Ability Scores
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AbilityScoreBlock
            scores={final}
            canEdit={canEdit}
            onSave={writes.saveAbilityScore}
          />
          <p className="mt-2 text-xs text-muted-foreground">
            Includes +2/+1 from {character.background} background
            {canEdit && " · click any score to edit"}
          </p>
        </CardContent>
      </Card>

      {beforeSkills}

      {/* ── Skills ── */}
      <SkillsPanel
        finalScores={final}
        effects={rules.effects}
        proficiencies={character.proficiencies}
        proficiencyBonus={derived.proficiencyBonus}
        halfProficiency={n.joat}
        canEdit={canEdit}
        characterId={character.id}
        onRefresh={onRefreshCharacter}
      />

      {/* ── Saving Throws ── */}
      <SavingThrowsCard
        final={final}
        proficiencyBonus={derived.proficiencyBonus}
        savingThrowProficiencies={character.saving_throw_proficiencies}
        canEdit={canEdit}
        onSave={writes.saveSavingThrows}
      />
    </>
  );
}

export function SheetCombat({ v }: { v: SheetView }) {
  const {
    character,
    inventory,
    spells,
    n,
    final,
    derived,
    rules,
    writes,
    attackList,
    spellFx,
    slots,
    expend,
    recover,
    canEdit,
    isOwn,
    isDM,
    onRefreshInventory,
    onRefreshAttacks,
    onRefreshSpells,
  } = v;
  return (
    <>
      {/* ── Weapons & Damage Cantrips ── */}
      <Card>
        <CardContent className="pt-6">
          <AttacksPanel
            characterId={character.id}
            character={character}
            attacks={attackList}
            catalog={rules.catalog}
            onAddWeapon={(w) =>
              void addToInventory(character.id, w).then(onRefreshInventory)
            }
            spells={spells}
            isOwn={canEdit}
            onRefresh={onRefreshAttacks}
            spellEffects={spellFx}
          />
        </CardContent>
      </Card>

      {/* ── Cantrips & Prepared Spells ── */}
      <Card>
        <CardContent className="pt-6">
          <SpellsPanel
            characterId={character.id}
            characterClass={character.class}
            level={character.level}
            spellcastingAbility={n.spellAbility}
            spellAttackMod={n.spellAttackMod}
            spellSaveDc={n.spellSaveDc}
            spells={spells}
            slots={slots}
            expend={expend}
            recover={recover}
            isOwn={canEdit}
            onRefresh={onRefreshSpells}
            preparedOutsideLimit={rules.preparedOutsideLimit}
            ruleSpells={rules.spells}
            castingNote={(name) =>
              spellFx.castingNote(name, n.spellAbility, derived.proficiencyBonus)
            }
          />
        </CardContent>
      </Card>

      <InventoryCard
        character={character}
        inventory={inventory}
        final={final}
        rules={rules}
        canChangeMoney={isOwn || isDM}
        onSaveMoney={writes.saveMoney}
        onRefreshInventory={onRefreshInventory}
      />
    </>
  );
}
