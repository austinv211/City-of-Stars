import { useCharacterAddOnData, type SlotProps } from "@/addons/sdk";
import { DisguisePanel } from "./DisguisePanel";
import { FormArtPanel } from "./FormArtPanel";
import { meta, NO_ART, type FormArtData } from "./meta";
import { PolymorphPanel } from "./PolymorphPanel";
import { RestScenePanel } from "./RestScenePanel";
import { UltimatePanel } from "./UltimatePanel";

/**
 * Wild Forms on the sheet: form art (R3), ultimate forms (R6), Polymorph
 * and disguises (R7) and the rest scene (R8). The
 * character's data loads once, so one section's save never drops the
 * other's change.
 */
export function WildFormsPanel(props: SlotProps["sheetPanel"]) {
  const { data, save } = useCharacterAddOnData<FormArtData>(
    meta,
    props.characterId,
    NO_ART,
  );
  return (
    <div className="space-y-4">
      <UltimatePanel {...props} data={data} save={save} />
      <PolymorphPanel {...props} />
      <DisguisePanel {...props} />
      <FormArtPanel {...props} data={data} save={save} />
      <RestScenePanel {...props} data={data} save={save} />
    </div>
  );
}
