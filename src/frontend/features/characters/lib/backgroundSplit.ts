import type { AbilityName } from "../types/character.types";

/**
 * The +2/+1 a background starts on: the class's main abilities first, where
 * the background offers them, so a Sage Wizard doesn't open on +2
 * Constitution. The player can still change it.
 */
export function suggestedSplit(
  options: readonly AbilityName[],
  classPrimaries: readonly AbilityName[],
): Partial<Record<AbilityName, number>> {
  const [two, one] = [
    ...options.filter((a) => classPrimaries.includes(a)),
    ...options.filter((a) => !classPrimaries.includes(a)),
  ];
  return { [two]: 2, [one]: 1 };
}
