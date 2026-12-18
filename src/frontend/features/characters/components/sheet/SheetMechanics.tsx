import { useMechanics } from "@/core/hooks/useMechanics";
import {
  activateAbility,
  setMeterValue,
  withdrawAbilityRequest,
} from "@/core/lib/mechanicsApi";
import { AddOnSlot } from "@/core/addons/AddOnSlot";
import { drawnByAddOn } from "@/core/addons/addons";
import { useCurrentAddOns } from "@/core/addons/addOnsState";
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
  const { modules } = useCurrentAddOns();
  return (
    <>
      <CharacterMechanics
        characterId={characterId}
        // An add-on that draws its own meter shows it in its panel (0079).
        meters={m.meters.filter((meter) => !drawnByAddOn(modules, meter))}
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
        onWithdraw={async (requestId) => {
          await withdrawAbilityRequest(requestId);
          m.reload();
        }}
      />
      <AddOnSlot
        name="sheetPanel"
        props={{ campaignId, characterId, canEdit: isOwn || isDM }}
      />
    </>
  );
}
