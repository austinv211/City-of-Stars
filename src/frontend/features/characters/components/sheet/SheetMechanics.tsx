import { useMechanics } from "@/core/hooks/useMechanics";
import { activateAbility, setMeterValue } from "@/core/lib/mechanicsApi";
import { CharacterMechanics } from "./CharacterMechanics";

/** The sheet's campaign mechanics, live from the character's campaign. */
export function SheetMechanics({
  characterId,
  campaignId,
  isOwn,
  isDM,
}: {
  characterId: string;
  campaignId: string;
  isOwn: boolean;
  isDM: boolean;
}) {
  const m = useMechanics(campaignId);
  return (
    <CharacterMechanics
      characterId={characterId}
      meters={m.meters}
      abilities={m.abilities}
      values={m.values}
      requests={m.requests}
      canUse={isOwn}
      isDM={isDM}
      onUse={(abilityId) => activateAbility(abilityId, characterId)}
      onSetValue={async (meterId, value) => {
        await setMeterValue(meterId, value, characterId);
      }}
    />
  );
}
