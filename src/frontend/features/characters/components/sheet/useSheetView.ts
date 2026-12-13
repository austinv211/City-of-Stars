import { useSpellSlots } from "../../hooks/useSpellSlots";
import { useSheetRules } from "../../hooks/useSheetRules";
import { useAttackList } from "../../hooks/useAttackList";
import { useCharacterWrites } from "../../hooks/useCharacterWrites";
import { useLevelUpDialog } from "../../hooks/useLevelUpDialog";
import { spellHooks } from "../../lib/spellEffects";
import { sheetNumbers } from "../../lib/sheetNumbers";
import type {
  CharacterAttack,
  CharacterInventoryItem,
  CharacterSpell,
  CharacterWithScores,
} from "../../types/character.types";

export interface Props {
  character: CharacterWithScores;
  inventory: CharacterInventoryItem[];
  attacks: CharacterAttack[];
  spells: CharacterSpell[];
  onRefreshInventory: () => void;
  onRefreshAttacks: () => void;
  onRefreshSpells: () => void;
  onRefreshCharacter: () => void;
  isOwn: boolean;
  isDM?: boolean;
  canEdit: boolean;
}

/** Everything the sheet's sections read and do, worked out once. */
export function useSheetView(props: Props) {
  const { character, inventory, attacks, spells, isOwn, onRefreshCharacter } = props;
  const levelUp = useLevelUpDialog(character.level_up_pending, isOwn);
  const writes = useCharacterWrites(character, onRefreshCharacter);
  const {
    slots,
    expend,
    recover,
    longRest: slotsLongRest,
  } = useSpellSlots(character.id, character.class, character.level, character.subclass);
  const rules = useSheetRules(character);
  const attackList = useAttackList(character, attacks, inventory);
  const n = sheetNumbers(character, inventory, rules);
  return {
    ...props,
    isDM: props.isDM ?? false,
    levelUp,
    writes,
    slots,
    expend,
    recover,
    slotsLongRest,
    rules,
    attackList,
    n,
    final: n.final,
    derived: n.derived,
    spellFx: spellHooks({ ...rules, final: n.final }),
    concentrationSpells: spells.filter((s) => s.concentration).map((s) => s.name),
  };
}

export type SheetView = ReturnType<typeof useSheetView>;
