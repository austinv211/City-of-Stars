import type { CSSProperties } from "react";
import { Flame, type LucideIcon } from "lucide-react";
import type { CreatureGroup } from "./groups";
import { Owl } from "./labIcons";
import { GOLD, presetOf } from "./presets";

/** The crest's dark ground, under the gold (decision 0059). */
const CREST_GROUND = "oklch(0.24 0.05 85)";

/**
 * An ultimate form's emblem: flame for the dragon, owl for the owlbear, and
 * for a custom form its creature group's icon.
 */
export function crestOf(
  formKey: string,
  group: CreatureGroup,
): { id: string; Icon: LucideIcon } {
  const preset = presetOf(formKey);
  if (preset?.id === "young-dragon") return { id: preset.id, Icon: Flame };
  if (preset?.id === "owlbear") return { id: preset.id, Icon: Owl };
  return { id: "custom", Icon: group.Icon };
}

/** A gold double ring: the frame, then a thin inner line (decision 0059). */
export const crestFrame: CSSProperties = {
  borderColor: GOLD,
  background: CREST_GROUND,
  boxShadow: `inset 0 0 0 3px ${CREST_GROUND}, inset 0 0 0 4px ${GOLD}`,
};
