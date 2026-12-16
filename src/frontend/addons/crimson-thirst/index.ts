import {
  CONTRACT_VERSION,
  isAddOnMember,
  setAddOnMember,
  type AddOn,
  type AddOnBundle,
  type HookContext,
} from "@/addons/sdk";
import { HungerBadge } from "./HungerBadge";
import { HungerPanel } from "./HungerPanel";
import { HEAL, HUNGER, HUNGER_MAX, meta } from "./meta";
import { Settings } from "./Settings";
import { StartAsVampire } from "./StartAsVampire";

/**
 * Hunger and healing paid in it (decisions 0038, 0073, 0074, 0077, 0078):
 * both apply only to the characters the DM turns, or who start as vampires.
 */
const mechanics: AddOnBundle = {
  meters: [
    {
      key: HUNGER,
      scope: "character",
      name: "Hunger",
      description: "A vampire's hunger. Healing raises it; feeding lowers it. At 5, frenzy threatens.",
      color: "rose",
      min_value: 0,
      max_value: HUNGER_MAX,
      start_value: 1,
      members: true,
    },
  ],
  abilities: [
    {
      key: HEAL,
      name: "Heal with Hunger",
      description: "Regain one Hit Die + CON modifier in HP. Hunger rises by 1.",
      who: "player",
      cost_meter: HUNGER,
      cost_amount: 1,
      heals: true,
      members: true,
    },
  ],
  triggers: [],
};

/** A vampire's rests restore no HP or Hit Dice (R8). */
async function restLimit({ campaignId, characterId }: { campaignId: string; characterId: string }) {
  const vampire = await isAddOnMember(campaignId, meta.id, characterId);
  return vampire ? "A vampire heals only with Hunger." : null;
}

/** A character created as a vampire is turned at once (R1, decision 0079). */
async function onCharacterCreated({ campaignId, characterId, choice }: HookContext["onCharacterCreated"]) {
  if (choice === true) await setAddOnMember(campaignId, meta.id, characterId, true);
}

/**
 * Crimson Thirst (plan crimson-thirst-addon): 4a, becoming a vampire,
 * Hunger and healing. Frenzy, feeding and the coffin scene follow (0071).
 */
const crimsonThirst: AddOn = {
  ...meta,
  contractVersion: CONTRACT_VERSION,
  mechanics,
  drawsMeters: [HUNGER],
  settings: {
    players_may_join: {
      kind: "boolean",
      label: "Players can start as a vampire",
      default: false,
    },
  },
  slots: {
    sheetPanel: HungerPanel,
    characterBadge: HungerBadge,
    creatorStep: StartAsVampire,
    settings: Settings,
  },
  hooks: { restLimit, onCharacterCreated },
};

export default crimsonThirst;
