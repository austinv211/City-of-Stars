import { useState } from "react";
import { Separator } from "@/core/components/ui/separator";
import { PersonalityPanel } from "./PersonalityPanel";
import { ProficienciesPanel } from "./ProficienciesPanel";
import { DefensesPanel } from "./DefensesPanel";
import { ResourcesPanel } from "./ResourcesPanel";
import { FeaturesPanel } from "./FeaturesPanel";
import { VoidPanel } from "./VoidPanel";
import { LevelUpWizard } from "./levelup/LevelUpWizard";
import { ChoicesPrompt } from "./ChoicesPrompt";
import { ArtUpload } from "./ArtUpload";
import { SheetHeader } from "./sheet/SheetHeader";
import { SheetAbilities, SheetCombat, SheetVitals } from "./sheet/SheetSections";
import { useSheetView, type Props } from "./sheet/useSheetView";

/** A character's full sheet (the page's body, under the edit controls). */
export function CharacterSheet(props: Props) {
  const v = useSheetView(props);
  const { character, canEdit, isOwn, isDM, levelUp, rules, onRefreshCharacter } = v;
  const [artUrl, setArtUrl] = useState(character.art_url);

  return (
    <div className="space-y-6">
      <ArtUpload
        characterId={character.id}
        artUrl={artUrl}
        name={character.name}
        canEdit={canEdit}
        onUpdated={setArtUrl}
      />
      <SheetHeader
        character={character}
        canEdit={canEdit}
        isOwn={isOwn}
        onLevelUp={() => levelUp.setOpen(true)}
      />

      {/* ── Choices the rules say are still open (decision 0006) ── */}
      {isOwn && !character.level_up_pending && <ChoicesPrompt />}

      <SheetVitals v={v} />

      <SheetAbilities v={v} />

      {/* ── Class Features & Traits ── */}
      <FeaturesPanel characterId={character.id} canEdit={canEdit} />

      {/* ── Class Resources ── */}
      <ResourcesPanel characterId={character.id} canEdit={canEdit} />

      {/* ── Proficiencies & Languages ── */}
      <ProficienciesPanel
        character={character}
        isOwn={canEdit}
        onRefresh={onRefreshCharacter}
        options={rules.proficiencyOptions}
      />

      {/* ── Defenses, Senses & Movement ── */}
      <DefensesPanel
        character={character}
        canEdit={canEdit}
        onRefresh={onRefreshCharacter}
        strengthScore={v.final.strength}
        extraSenses={rules.effects.extraSenses}
      />

      <SheetCombat v={v} />

      {/* ── Personality & Roleplay ── */}
      <PersonalityPanel
        character={character}
        isOwn={canEdit}
        onRefresh={onRefreshCharacter}
      />

      {/* ── Will of the Void ── */}
      <VoidPanel
        character={character}
        isOwn={isOwn}
        isDM={isDM}
        canEdit={canEdit}
        onRefresh={onRefreshCharacter}
      />

      <Separator />

      {isOwn && (
        <LevelUpWizard
          character={character}
          open={levelUp.open}
          onClose={() => levelUp.setOpen(false)}
          onDone={() => {
            levelUp.setOpen(false);
            onRefreshCharacter();
          }}
        />
      )}
    </div>
  );
}
