import { useCharacterAddOnData, type SlotProps } from "@/addons/sdk";
import { FormArtPanel } from "./FormArtPanel";
import { meta, NO_ART, type FormArtData } from "./meta";
import { UltimatePanel } from "./UltimatePanel";

/**
 * Wild Forms on the sheet: form art (R3) and ultimate forms (R6). The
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
      <FormArtPanel {...props} data={data} save={save} />
    </div>
  );
}
