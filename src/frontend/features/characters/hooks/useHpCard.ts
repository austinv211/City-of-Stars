import { useState } from "react";
import { CLASSES } from "../data/dnd2024.constants";
import { nextCount } from "../lib/deathSaves";
import { abilityModifier, type CharacterWithScores } from "../types/character.types";
import { useHitDiceRoll } from "./useHitDiceRoll";
import { useHpSave } from "./useHpSave";
import { useLocalCopy } from "./useLocalCopy";
import { useRest } from "./useRest";

type HpField = "hp_current" | "hp_max" | "hp_temp";

/** The character's HP, Hit Dice and death saves, kept ahead of the server while they save. */
function useHpNumbers(character: CharacterWithScores) {
  const [current, setCurrent] = useLocalCopy(
    character.hp_current ?? character.hp_max ?? 0,
  );
  const [max, setMax] = useLocalCopy(character.hp_max ?? 0);
  const [temp, setTemp] = useLocalCopy(character.hp_temp);
  const [hitDice, setHitDice] = useLocalCopy(
    character.hit_dice_current ?? character.level,
  );
  const [successes, setSuccesses] = useLocalCopy(character.death_save_successes);
  const [failures, setFailures] = useLocalCopy(character.death_save_failures);
  return {
    current,
    setCurrent,
    max,
    setMax,
    temp,
    setTemp,
    hitDice,
    setHitDice,
    successes,
    setSuccesses,
    failures,
    setFailures,
  };
}

/**
 * Everything the HP card does: its numbers, what they're derived from, and
 * the actions that change and save them.
 */
export function useHpCard(
  character: CharacterWithScores,
  constitutionScore: number,
  canEdit: boolean,
  rests: {
    onSlotsLongRest: () => Promise<void>;
    onSlotsShortRest?: () => Promise<void>;
    onRefresh: () => void;
  },
) {
  const n = useHpNumbers(character);
  const [rollingDie, setRollingDie] = useState(false);
  const { save, saving } = useHpSave(character, rests.onRefresh);
  const rollHitDice = useHitDiceRoll();
  const rest = useRest(character, rests.onSlotsLongRest, rests.onSlotsShortRest);

  const hitDie = CLASSES.find((c) => c.name === character.class)?.hitDie ?? 8;
  const conMod = abilityModifier(constitutionScore);
  const suggestedMax =
    hitDie + conMod + (character.level - 1) * (Math.ceil(hitDie / 2) + conMod);

  async function longRest() {
    const limited = await rest.longRest();
    if (!limited) {
      const recovered = Math.max(1, Math.floor(character.level / 2));
      n.setCurrent(n.max);
      n.setHitDice(Math.min(character.level, n.hitDice + recovered));
    }
    n.setSuccesses(0);
    n.setFailures(0);
    rests.onRefresh();
  }

  async function shortRest(dice: number) {
    const { healed, spent } = await rest.shortRest(dice);
    n.setCurrent(Math.min(n.max, n.current + healed));
    n.setHitDice(Math.max(0, n.hitDice - spent));
    return healed;
  }

  async function spendHitDie() {
    if (!canEdit || n.hitDice <= 0 || rollingDie) return;
    // On the dice roller, so the table sees it (decision 0088).
    setRollingDie(true);
    const healed = await rollHitDice({
      campaignId: character.campaign_id,
      characterName: character.name,
      count: 1,
      hitDie,
      conMod,
      label: "Hit Die",
    }).finally(() => setRollingDie(false));
    const hp = Math.min(n.max, n.current + healed);
    n.setCurrent(hp);
    n.setHitDice(n.hitDice - 1);
    void save({ hp_current: hp, hit_dice_current: n.hitDice - 1 });
  }

  function saveHp(field: HpField, value: number) {
    ({ hp_current: n.setCurrent, hp_max: n.setMax, hp_temp: n.setTemp })[field](value);
    void save({ [field]: value });
  }

  function tapDeathSave(kind: "successes" | "failures", index: number) {
    if (!canEdit) return;
    const count = nextCount(n[kind], index);
    if (kind === "successes") {
      n.setSuccesses(count);
      void save({ death_save_successes: count });
    } else {
      n.setFailures(count);
      void save({ death_save_failures: count });
    }
  }

  function clearDeathSaves() {
    n.setSuccesses(0);
    n.setFailures(0);
    void save({ death_save_successes: 0, death_save_failures: 0 });
  }

  function resetHitDice() {
    n.setHitDice(character.level);
    void save({ hit_dice_current: character.level });
  }

  return {
    ...n,
    hitDie,
    conMod,
    suggestedMax,
    saving,
    rollingDie,
    rest,
    longRest,
    shortRest,
    spendHitDie,
    saveHp,
    tapDeathSave,
    clearDeathSaves,
    resetHitDice,
  };
}
