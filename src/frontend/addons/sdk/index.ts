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
  type AddOnHooks,
  type AddOnListing,
  type AddOnSlots,
  type HookContext,
  type PortraitSize,
  type PortraitTransformation,
  type SettingsSchema,
  type SlotProps,
} from "@/core/addons/contract";
export { transitions, enterFrom, enterTo, EASE } from "@/core/lib/motion";
export { CardArtFrame } from "./CardArtFrame";
export { useCharacterAddOnData } from "./useAddOnData";
export { Button } from "@/core/components/ui/button";
export { Checkbox } from "@/core/components/ui/checkbox";
export { useReducedMotion } from "@/core/hooks/useFeelPrefs";
export { HYBRID_PREFIX } from "@/lib/ruleset/wildShape";
export { requestedForm } from "@/core/lib/mechanics";
export {
  useAddOnMechanics,
  useCharacterBasics,
  useIsDM,
  type AbilityDetails,
} from "./mechanics";
export {
  uploadCharacterImage,
  useFormNames,
  useKnownForms,
  type KnownForm,
} from "./forms";
