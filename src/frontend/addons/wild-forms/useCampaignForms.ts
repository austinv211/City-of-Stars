import { useCallback, useMemo } from "react";
import { useCampaignAddOnData } from "@/addons/sdk";
import { iconKeyOf, readCampaignForms, type CampaignForms } from "./customForms";
import { groupOf, type CreatureGroup } from "./groups";
import { meta } from "./meta";

/** The campaign's custom forms and hidden presets (decision 0064). */
export function useCampaignForms() {
  const { data, save } = useCampaignAddOnData<unknown>(meta, {});
  const forms = useMemo(() => readCampaignForms(data), [data]);
  return { data: forms, save: save as (next: CampaignForms) => Promise<void> };
}

/** A form's creature group; a custom form shows its Beast's. */
export function useGroupOf(): (key: string) => CreatureGroup {
  const { data } = useCampaignForms();
  return useCallback((key: string) => groupOf(iconKeyOf(data, key)), [data]);
}
