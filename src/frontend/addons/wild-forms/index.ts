import {
  CONTRACT_VERSION,
  readCharacterAddOnData,
  sendCampaignSignal,
  type AddOn,
  type AddOnBundle,
  type HookContext,
} from "@/addons/sdk";
import { CampaignFormsPanel } from "./CampaignFormsPanel";
import { readCampaignForms, toAddOnForms } from "./customForms";
import { FormPortrait } from "./FormPortrait";
import { EVOLUTION, meta, NO_ART, type FormArtData } from "./meta";
import type { RestSignal } from "./restScenes";
import { isDruid } from "./druids";
import { WildFormsEncounter } from "./WildFormsEncounter";
import { WildFormsPanel, WildFormsTop } from "./WildFormsPanel";

/**
 * Evolution and the ultimate form (decision 0060), built from the engine's
 * generic pieces: a meter that fills as encounters end in Wild Shape, and an
 * ability that needs it full, takes a form and empties it.
 */
const mechanics: AddOnBundle = {
  meters: [
    {
      key: EVOLUTION,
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
      requires_meter: EVOLUTION,
      requires_value: 10,
      transforms: true,
    },
    {
      key: "polymorph",
      name: "Polymorph",
      description:
        "Turn a character into a Beast of CR up to their level, with the DM's approval. Spends a level 4+ slot and Concentration (decision 0069).",
      who: "approval",
      slot: "action",
      transforms: true,
      targets_others: true,
      spell_slot: 4,
      concentration: true,
    },
  ],
  triggers: [
    {
      event_kind: "encounter_ended",
      event_condition: "wild_shape",
      effect: "add",
      amount: "1",
      target: "same",
      target_meter: EVOLUTION,
    },
    {
      event_kind: "ability_used",
      event_ability: "ultimate",
      effect: "reset_min",
      target: "same",
      target_meter: EVOLUTION,
    },
  ],
};

/**
 * Tells the campaign's screens to play the character's rest scene (R8,
 * decision 0068), unless another add-on plays its own (decision 0085).
 */
async function onRest({
  campaignId,
  characterId,
  kind,
  sceneBy,
}: HookContext["onRest"]) {
  if (sceneBy && sceneBy !== meta.id) return;
  const data = await readCharacterAddOnData<FormArtData>(meta, characterId, NO_ART);
  const signal: RestSignal = { characterId, kind, scene: data.restScene };
  sendCampaignSignal(campaignId, "rest", signal);
}

/**
 * Wild Forms (plan wild-forms-addon): the transformation scene and form art
 * (3b), Evolution and ultimate forms (3c), rest scenes (3d), Polymorph and
 * disguises (3d2). Turned off, Wild Shape works by
 * the rules alone (decision 0031).
 */
const wildForms: AddOn = {
  ...meta,
  contractVersion: CONTRACT_VERSION,
  mechanics,
  // Its panel draws Evolution, and only for Druids (decision 0087).
  drawsMeters: [EVOLUTION],
  showsMeter: (key, character) => key !== EVOLUTION || isDruid(character.class),
  slots: {
    campaignPanel: CampaignFormsPanel,
    portrait: FormPortrait,
    sheetTop: WildFormsTop,
    sheetPanel: WildFormsPanel,
    encounterSection: WildFormsEncounter,
  },
  forms: (data) => toAddOnForms(readCampaignForms(data)),
  hooks: { onRest },
};

export default wildForms;
