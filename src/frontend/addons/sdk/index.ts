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
export { useReducedMotion } from "@/core/hooks/useFeelPrefs";
export {
  uploadCharacterImage,
  useFormNames,
  useKnownForms,
  type KnownForm,
} from "./forms";
