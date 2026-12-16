import { useMemo } from "react";
import { buildCharacter, emptyCharacter } from "@/lib/ruleset/engine";
import { equipmentCatalog } from "../lib/equipmentCatalog";
import { proficiencyOptions, type ProficiencyOptions } from "../lib/grantLabels";
import { characterBuild } from "../lib/holdings";
import { preparedOutsideLimit } from "../lib/preparedLimit";
import { sheetEffects } from "../lib/sheetEffects";
import type { CharacterWithScores } from "../types/character.types";
import { useRuleset } from "./useRuleset";
import { transformed } from "../lib/shapeShift";
import { useFormBlocks } from "./useFormBlocks";

const NONE = new Set<string>();
const NO_OPTIONS: ProficiencyOptions = {
  armor: [],
  weapons: [],
  tools: [],
  languages: [],
};

/**
 * What the rules engine says about a sheet, for the panels that read it.
 * Characters the rules don't know get the neutral answers.
 */
export function useSheetRules(character: CharacterWithScores | null) {
  const { ruleset, error } = useRuleset();
  // The stat block the character has taken: Wild Shape or an ultimate form.
  const formKey = transformed(character)?.statBlock ?? null;
  const blocks = useFormBlocks([formKey]);
  const form = formKey ? blocks.block(formKey) : null;
  return useMemo(() => {
    const content = {
      /**
       * The rules have answered: loaded, or failed to load and won't. Numbers
       * that include effects (initiative) wait for this, so what's shown is
       * what's rolled.
       */
      ready: ruleset !== null || error !== null,
      /** 2024 armor, for the AC worked out from equipped items. */
      armor: ruleset?.all("armor") ?? [],
      /** 2024 weapons, for the attacks worked out from the inventory. */
      weapons: ruleset?.all("weapon") ?? [],
      /** Weapons, armor and gear, for the item and attack pickers. */
      catalog: ruleset ? equipmentCatalog(ruleset) : [],
      /** 2024 spells, for the spell picker. */
      spells: ruleset?.all("spell") ?? [],
      /** Suggestions for the Proficiencies pickers. */
      proficiencyOptions: ruleset ? proficiencyOptions(ruleset) : NO_OPTIONS,
      /** The stat block the character has taken (decisions 0020, 0061). */
      form,
    };
    const build = ruleset && character ? characterBuild(ruleset, character) : null;
    if (!ruleset || !build) {
      return {
        ...content,
        preparedOutsideLimit: NONE,
        masteries: NONE,
        effects: sheetEffects(emptyCharacter()),
        built: null,
      };
    }
    const built = buildCharacter(ruleset, build.selection, build.decisions);
    return {
      ...content,
      /** Spells a rule keeps prepared, by lower-cased name. */
      preparedOutsideLimit: preparedOutsideLimit(ruleset, built),
      /** Weapon keys whose mastery the character has. */
      masteries: new Set(Object.keys(built.weaponMasteries)),
      /** What the build's effect grants add to the sheet (decision 0019). */
      effects: sheetEffects(built),
      /** The build, for per-spell casting abilities. */
      built,
    };
  }, [ruleset, error, character, form]);
}
