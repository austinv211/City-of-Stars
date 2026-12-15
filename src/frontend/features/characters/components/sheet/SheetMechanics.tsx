import { useMechanics } from "@/core/hooks/useMechanics";
import { activateAbility, setMeterValue } from "@/core/lib/mechanicsApi";
import { AddOnSlot } from "@/core/addons/AddOnSlot";
import { useAddOnHooks } from "@/core/addons/useAddOnHooks";
import { CharacterMechanics } from "./CharacterMechanics";

/** The sheet's campaign mechanics, live from the character's campaign, then add-on panels. */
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
  const runAddOnHook = useAddOnHooks();
  return (
    <>
      <CharacterMechanics
        characterId={characterId}
        meters={m.meters}
        abilities={m.abilities}
        values={m.values}
        requests={m.requests}
        canUse={isOwn}
        isDM={isDM}
        onUse={async (abilityId) => {
          const result = await activateAbility(abilityId, characterId);
          if (result.status === "applied") {
            await runAddOnHook("onAbilityUsed", { campaignId, abilityId, characterId });
          }
          return result;
        }}
        onSetValue={async (meterId, value) => {
          await setMeterValue(meterId, value, characterId);
        }}
      />
      <AddOnSlot
        name="sheetPanel"
        props={{ campaignId, characterId, canEdit: isOwn || isDM }}
      />
    </>
  );
}
