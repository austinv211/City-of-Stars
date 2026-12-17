import { useCharacterAddOnData, type SlotProps } from "@/addons/sdk";
import { DisguisePanel } from "./DisguisePanel";
import { FormArtPanel } from "./FormArtPanel";
import { meta, NO_ART, type FormArtData } from "./meta";
import { PolymorphPanel } from "./PolymorphPanel";
import { RestScenePanel } from "./RestScenePanel";
import { UltimatePanel } from "./UltimatePanel";

/** Wild Forms at the top of the sheet: a Druid's ultimate forms (decision 0086). */
export function WildFormsTop(props: SlotProps["sheetTop"]) {
  const { data, save } = useCharacterAddOnData<FormArtData>(
    meta,
    props.characterId,
    NO_ART,
  );
  return <UltimatePanel {...props} data={data} save={save} />;
}

/**
 * Wild Forms lower on the sheet: Polymorph and disguises (R7), form art
 * (R3) and the rest scene (R8). Every part shares one copy of the
 * character's data, so one section's save never drops another's change.
 */
export function WildFormsPanel(props: SlotProps["sheetPanel"]) {
  const { data, save } = useCharacterAddOnData<FormArtData>(
    meta,
    props.characterId,
    NO_ART,
  );
  return (
    <div className="space-y-4">
      <PolymorphPanel {...props} />
      <DisguisePanel {...props} />
      <FormArtPanel {...props} data={data} save={save} />
      <RestScenePanel {...props} data={data} save={save} />
    </div>
  );
}
