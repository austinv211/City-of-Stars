import type { ReactNode } from "react";
import type { RulesetIndex } from "@/lib/ruleset/engine";
import { useSheetChoices } from "../hooks/useSheetChoices";
import type { CharacterWithScores } from "../types/character.types";
import { SheetChoicesContext } from "./sheetDraft";

interface Props {
  character: CharacterWithScores;
  onChanged: () => void;
  children: ReactNode;
}

function Loaded({ ruleset, ...props }: Props & { ruleset: RulesetIndex }) {
  const choices = useSheetChoices(props.character, ruleset, props.onChanged);
  return (
    <SheetChoicesContext.Provider value={choices}>
      {props.children}
    </SheetChoicesContext.Provider>
  );
}

/**
 * Provides the sheet's shared draft of picks (decision 0017). `ruleset` must
 * not go from null to loaded under a mounted sheet: the wrapper would change
 * and remount it, dropping its local state. Wait for the ruleset first.
 */
export function SheetChoicesProvider({
  ruleset,
  ...props
}: Props & { ruleset: RulesetIndex | null }) {
  return ruleset ? <Loaded {...props} ruleset={ruleset} /> : props.children;
}
