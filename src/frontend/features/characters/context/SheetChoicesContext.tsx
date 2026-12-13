import type { ReactNode } from "react";
import type { RulesetIndex } from "@/lib/ruleset/engine";
import { useRuleset } from "../hooks/useRuleset";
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

/** Provides the sheet's shared draft of picks (decision 0017). */
export function SheetChoicesProvider(props: Props) {
  const { ruleset } = useRuleset();
  return ruleset ? <Loaded {...props} ruleset={ruleset} /> : props.children;
}
