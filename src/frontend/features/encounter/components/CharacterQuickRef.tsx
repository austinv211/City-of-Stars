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

/** A character's numbers at a glance during an encounter. */
export function CharacterQuickRef(props: QuickRefProps) {
  const v = useQuickRefView(props);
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
      <Separator />
      <FooterSection v={v} />
    </div>
  );
}
