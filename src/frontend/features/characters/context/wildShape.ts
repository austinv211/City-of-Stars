import { createContext, useContext } from "react";
import type { WildShape } from "../hooks/useWildShape";

/** Shape-shifting for the Wild Shape row, with whether this viewer may (decision 0020). */
export const WildShapeContext = createContext<
  (WildShape & { canShift: boolean }) | null
>(null);

export const useWildShapeContext = () => useContext(WildShapeContext);
