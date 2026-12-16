import { Separator } from "@/core/components/ui/separator";
import { HpSection, DeathSaves, StatusSection } from "./quickref/QuickRefHealth";
import {
  DerivedStats,
  PassivePerception,
  AbilityGrid,
  SaveGrid,
  DefensesSection,
  SkillsSection,
} from "./quickref/QuickRefCombat";
import {
  AttacksSection,
  CantripsSection,
  SpellSlotsSection,
  PreparedSpellsSection,
  ResourcesSection,
  FeaturesSection,
  FooterSection,
} from "./quickref/QuickRefKit";
import { useQuickRefView, type QuickRefProps } from "./quickref/useQuickRefView";
import { CampaignAbilitiesSection } from "./quickref/CampaignAbilitiesSection";
import { useMechanics } from "@/core/hooks/useMechanics";
import { useCampaign } from "@/core/context/CampaignContext";
import { abilitiesBySlot } from "../lib/encounterAbilities";
import { AddOnSlot } from "@/core/addons/AddOnSlot";
import { useAuth } from "@/core/context/AuthContext";

/** A character's numbers at a glance during an encounter. */
export function CharacterQuickRef(props: QuickRefProps) {
  const v = useQuickRefView(props);
  const { isDM } = useCampaign();
  const { user } = useAuth();
  const canEdit = isDM || props.character.owner_id === user?.id;
  const { abilities } = useMechanics(props.character.campaign_id);
  return (
    <div className="space-y-3 text-xs">
      <HpSection v={v} />
      <DeathSaves v={v} />
      <StatusSection v={v} />
      <Separator />
      <DerivedStats v={v} />
      <PassivePerception v={v} />
      <Separator />
      <AbilityGrid v={v} />
      <Separator />
      <SaveGrid v={v} />
      <DefensesSection v={v} />
      <SkillsSection v={v} />
      <AttacksSection v={v} />
      <CantripsSection v={v} />
      <SpellSlotsSection v={v} />
      <PreparedSpellsSection v={v} />
      <ResourcesSection v={v} />
      <FeaturesSection v={v} />
      <CampaignAbilitiesSection
        bySlot={abilitiesBySlot(abilities, props.character.id, isDM)}
      />
      <AddOnSlot
        name="encounterSection"
        props={{
          campaignId: props.character.campaign_id,
          characterId: props.character.id,
          canEdit,
        }}
      />
      <Separator />
      <FooterSection v={v} />
    </div>
  );
}
