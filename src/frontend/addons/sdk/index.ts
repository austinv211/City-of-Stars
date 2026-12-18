/**
 * The add-on SDK: the only module add-ons import from the app (R2).
 * Everything here is part of the contract; changing it means bumping
 * CONTRACT_VERSION (docs/references/addons.md).
 */
export {
  CONTRACT_VERSION,
  type AddOn,
  type AddOnBundle,
  type AddOnEntry,
  type AddOnForm,
  type AddOnHooks,
  type AddOnListing,
  type AddOnSlots,
  type HookContext,
  type RestContext,
  type PortraitSize,
  type PortraitTransformation,
  type SettingsSchema,
  type SlotProps,
} from "@/core/addons/contract";
export { transitions, enterFrom, enterTo, EASE } from "@/core/lib/motion";
export { CardArtFrame } from "./CardArtFrame";
export { WaitingForDm } from "@/core/components/mechanics/WaitingForDm";
export { readCharacterAddOnData, useCharacterAddOnData } from "./useAddOnData";
export { sendCampaignSignal, useCampaignSignal } from "@/core/addons/campaignSignal";
export { Button } from "@/core/components/ui/button";
export { MeterSegments } from "@/core/components/MeterSegments";
export { Checkbox } from "@/core/components/ui/checkbox";
export { Input } from "@/core/components/ui/input";
export { Label } from "@/core/components/ui/label";
export { NativeSelect } from "@/core/components/ui/native-select";
export { Textarea } from "@/core/components/ui/textarea";
export {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/core/components/ui/responsive-dialog";
export { useReducedMotion } from "@/core/hooks/useFeelPrefs";
export {
  HYBRID_PREFIX,
  beastShapes,
  crValue,
  formHint,
  formSpeeds,
} from "@/lib/ruleset/wildShape";
export type { MonsterContent } from "@/lib/ruleset/schema";
export {
  setDisguise,
  useBeasts,
  useCampaignAddOnData,
  useCampaignCharacters,
  useCampaignDruids,
  useKnowsSpell,
  type CampaignCharacter,
} from "./campaignForms";
export { requestedForm, type AbilityDetails } from "@/core/lib/mechanics";
export { useAddOnMechanics, useCharacterBasics, useIsDM } from "./mechanics";
export { isAddOnMember, setAddOnMember, useAddOnSettings } from "./members";
export { readAddOnMeters, type CharacterMeter } from "./meters";
export { Burst } from "./Burst";
export { SkipButton } from "./SkipButton";
export { burstSet, jitter, type BurstParticle } from "./burstSet";
export { requestRoll, type NewRollRequest } from "@/core/lib/rollRequestsApi";
export {
  feedBloodOutcome,
  feedDeep,
  feedStop,
  readFight,
  useFeeds,
  type Combatant,
  type Fight,
  type VampireFeed,
} from "./feeds";
export { useHitDiceRoll, useSaveRoll, type HitDiceRoll } from "./rolls";
export { RollPrompt } from "@/features/characters/components/sheet/RollPrompt";
export {
  uploadCharacterImage,
  useFormNames,
  useKnownForms,
  type KnownForm,
} from "./forms";
