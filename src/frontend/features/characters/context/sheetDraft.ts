import { createContext, useContext } from "react";
import type { SheetChoices } from "../hooks/useSheetChoices";

/**
 * One draft of sheet picks shared by the feature rows, the "Choices to make"
 * prompt and the pinned edit bar (decision 0017). Null until the ruleset loads.
 */
export const SheetChoicesContext = createContext<SheetChoices | null>(null);

export function useSheetChoicesContext(): SheetChoices | null {
  return useContext(SheetChoicesContext);
}
