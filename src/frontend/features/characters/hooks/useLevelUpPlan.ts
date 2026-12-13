import { useEffect, useMemo, useState } from "react";
import { withDecision } from "@/lib/ruleset/build";
import type { Decisions, RulesetIndex } from "@/lib/ruleset/engine";
import type { Ability } from "@/lib/ruleset/schema";
import { errorMessage } from "@/lib/errorMessage";
import type { CharacterHoldings } from "../lib/buildSync";
import { planLevelSync } from "../lib/levelSync";
import { describeSync } from "../lib/describeSync";
import { characterBuild, loadHoldings } from "../lib/holdings";
import {
  abilityGains,
  hpGain,
  type HpGainInput,
  type LevelUpBuilds,
  levelUpBuilds,
  needsSubclass,
  newChoices,
  newFeatures,
} from "../lib/levelUp";
import { slotsForClass } from "../data/spellSlots";
import { abilityModifier, finalAbilityScores, type CharacterWithScores } from "../types/character.types";
import { withBonuses } from "../types/wizard.types";

const DEFAULT_SCORES = {
  strength: 10,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
};

/** A class the ruleset doesn't know still levels: by name, else a d8. */
function fallbackHitDie(ruleset: RulesetIndex, className: string): number {
  const cls = ruleset
    .all("class")
    .find((c) => c.name.toLowerCase() === className.toLowerCase());
  return cls?.hitDie ?? 8;
}

function currentScores(character: CharacterWithScores) {
  const sc = character.ability_scores;
  return finalAbilityScores(
    sc ?? DEFAULT_SCORES,
    sc?.background_bonus_primary,
    sc?.background_bonus_secondary,
  );
}

/** What the character already has, for the summary's "added to the sheet". */
function useHoldings(characterId: string) {
  const [holdings, setHoldings] = useState<CharacterHoldings | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  useEffect(() => {
    loadHoldings(characterId).then(setHoldings, (e: unknown) =>
      setLoadError(errorMessage(e)),
    );
  }, [characterId]);
  return { holdings, loadError };
}

/** Average or one roll of the hit die, and the HP that comes to. */
function useHpChoice(input: Omit<HpGainInput, "roll">, conMod: number) {
  const [method, setMethod] = useState<"average" | "roll">("average");
  const [roll, setRoll] = useState<number | null>(null);
  const full = { ...input, roll: method === "roll" ? roll : null };
  const gain = hpGain(full);
  return {
    hitDie: input.hitDie,
    conMod,
    method,
    setMethod,
    roll,
    rollDie: () => {
      setRoll(Math.floor(Math.random() * input.hitDie) + 1);
      setMethod("roll");
    },
    gain,
    // With no earlier levels the gain is this level's alone; the rest is retroactive.
    earlier: gain - hpGain({ ...full, oldLevel: 0 }),
    ready: method === "average" || roll !== null,
  };
}

/** What the level brings; empty for a character the ruleset can't rebuild. */
function levelDiff(
  builds: LevelUpBuilds | null,
  final: Partial<Record<Ability, number>>,
  targetLevel: number,
) {
  if (!builds)
    return { gains: {}, choices: [], features: [], perLevel: [0, 0], hitDie: null };
  const { before, after } = builds;
  return {
    gains: abilityGains(before, after, final, targetLevel),
    choices: newChoices(before, after),
    features: newFeatures(before, after),
    perLevel: [before.hpPerLevel, after.hpPerLevel],
    hitDie: after.hitDie,
  };
}

/**
 * Everything the level-up wizard shows and writes, derived from the rules
 * engine as the player picks (R3). Mount it fresh per level-up.
 */
export function useLevelUpPlan(character: CharacterWithScores, ruleset: RulesetIndex) {
  const [subclass, setSubclass] = useState<string | null>(null);
  const [decisions, setDecisions] = useState<Decisions>({});
  const { holdings, loadError } = useHoldings(character.id);

  const build = useMemo(() => characterBuild(ruleset, character), [ruleset, character]);
  const builds = useMemo(
    () => (build ? levelUpBuilds(ruleset, build, subclass, decisions) : null),
    [ruleset, build, subclass, decisions],
  );

  const targetLevel = character.level + 1;
  const final = currentScores(character);
  const diff = levelDiff(builds, final, targetLevel);
  const finalAfter = withBonuses(final, diff.gains);
  const hp = useHpChoice(
    {
      hitDie: diff.hitDie ?? fallbackHitDie(ruleset, character.class),
      oldLevel: character.level,
      conBefore: final.constitution,
      conAfter: finalAfter.constitution,
      perLevelBefore: diff.perLevel[0],
      perLevelAfter: diff.perLevel[1],
    },
    abilityModifier(finalAfter.constitution),
  );

  const askSubclass = !!build && needsSubclass(ruleset, build);
  const { choices } = diff;
  const subclassName = subclass
    ? (ruleset.get("subclass", subclass)?.name ?? null)
    : null;
  const unpicked = choices.filter((c) => c.remaining > 0).length;

  return {
    builds,
    targetLevel,
    classKey: build?.selection.class ?? "",
    askSubclass,
    subclass,
    setSubclass,
    subclassName,
    choices,
    features: diff.features,
    onChoice: (path: string, values: string[]) =>
      setDecisions((d) => withDecision(d, path, values)),
    openChoices: unpicked + (askSubclass && !subclass ? 1 : 0),
    abilityTotals: finalAfter,
    gains: diff.gains,
    slots: slotsForClass(
      character.class,
      targetLevel,
      subclassName ?? character.subclass,
    ),
    hp,
    /** Null while the sheet is still loading; empty for a build-less character. */
    additions: builds
      ? holdings &&
        describeSync(
          planLevelSync(builds.before, builds.after, ruleset, holdings),
          holdings,
        )
      : [],
    loadError,
  };
}
