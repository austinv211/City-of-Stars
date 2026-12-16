import { CONTRACT_VERSION, type AddOn, type AddOnBundle } from "@/addons/sdk";
import { CampaignFormsPanel } from "./CampaignFormsPanel";
import { readCampaignForms, toAddOnForms } from "./customForms";
import { FormPortrait } from "./FormPortrait";
import { meta } from "./meta";
import { WildFormsPanel } from "./WildFormsPanel";

/**
 * Evolution and the ultimate form (decision 0060), built from the engine's
 * generic pieces: a meter that fills as encounters end in Wild Shape, and an
 * ability that needs it full, takes a form and empties it.
 */
const mechanics: AddOnBundle = {
  meters: [
    {
      key: "evolution",
      scope: "character",
      name: "Evolution",
      description:
        "Fills by one for each encounter that ends with the Druid in Wild Shape. Full, it opens an ultimate form.",
      color: "gold",
      min_value: 0,
      max_value: 10,
      start_value: 0,
    },
  ],
  abilities: [
    {
      key: "ultimate",
      name: "Ultimate form",
      description: "Become an ultimate form the DM unlocked, with the DM's approval.",
      who: "approval",
      slot: "bonus",
      requires_meter: "evolution",
      requires_value: 10,
      transforms: true,
    },
  ],
  triggers: [
    {
      event_kind: "encounter_ended",
      event_condition: "wild_shape",
      effect: "add",
      amount: "1",
      target: "same",
      target_meter: "evolution",
    },
    {
      event_kind: "ability_used",
      event_ability: "ultimate",
      effect: "reset_min",
      target: "same",
      target_meter: "evolution",
    },
  ],
};

/**
 * Wild Forms (plan wild-forms-addon): the transformation scene and form art
 * (3b), Evolution and ultimate forms (3c). Turned off, Wild Shape works by
 * the rules alone (decision 0031).
 */
const wildForms: AddOn = {
  ...meta,
  contractVersion: CONTRACT_VERSION,
  mechanics,
  slots: {
    campaignPanel: CampaignFormsPanel,
    portrait: FormPortrait,
    sheetPanel: WildFormsPanel,
  },
  forms: (data) => toAddOnForms(readCampaignForms(data)),
};

export default wildForms;
