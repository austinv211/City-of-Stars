import {
  CONTRACT_VERSION,
  isAddOnMember,
  readAddOnMeters,
  requestRoll,
  sendCampaignSignal,
  setAddOnMember,
  type AddOn,
  type AddOnBundle,
  type HookContext,
  type RestContext,
} from "@/addons/sdk";
import { FrenzyPortrait } from "./FrenzyPortrait";
import { frenzyCheck } from "./frenzyCheck";
import { HungerBadge } from "./HungerBadge";
import { HungerPanel } from "./HungerPanel";
import { BLOOD, COFFIN, FEED, FRENZY, HEAL, HUNGER, HUNGER_MAX, meta } from "./meta";
import { Settings } from "./Settings";
import { StartAsVampire } from "./StartAsVampire";
import { VampireEncounterSection } from "./VampireEncounterSection";

/**
 * Hunger, healing paid in it, frenzy and feeding (decisions 0038, 0073,
 * 0074, 0077, 0078, 0081, 0083): all apply only to the characters the DM
 * turns, or who start as vampires. Feeding and giving blood need the DM;
 * the database checks and runs them as effects.
 */
const mechanics: AddOnBundle = {
  meters: [
    {
      key: HUNGER,
      scope: "character",
      name: "Hunger",
      description:
        "A vampire's hunger. Healing raises it; feeding lowers it. At 5, frenzy threatens.",
      color: "rose",
      min_value: 0,
      max_value: HUNGER_MAX,
      start_value: 1,
      members: true,
    },
    {
      key: FRENZY,
      scope: "character",
      name: "Frenzy",
      description: "1 while a vampire is frenzied. Feeding or the DM ends it.",
      color: "rose",
      min_value: 0,
      max_value: 1,
      start_value: 0,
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
    {
      key: FEED,
      name: "Feed",
      description: "Feed on a creature to lower Hunger. The DM approves.",
      who: "approval",
      effect: "feed",
      members: true,
    },
    {
      key: BLOOD,
      name: "Give your blood",
      description: "Give a dying victim your blood. If they die, they rise as a vampire.",
      who: "approval",
      effect: "give_blood",
      members: true,
    },
  ],
  triggers: [],
};

/** A vampire's rests restore no HP or Hit Dice (R8). */
async function restLimit({
  campaignId,
  characterId,
}: {
  campaignId: string;
  characterId: string;
}) {
  const vampire = await isAddOnMember(campaignId, meta.id, characterId);
  return vampire ? "A vampire heals only with Hunger." : null;
}

/**
 * A vampire's long rest is the coffin, in place of any other rest scene
 * (R10, decisions 0084, 0085). Short rests are left to the others.
 */
async function claimsRestScene({ campaignId, characterId, kind }: RestContext) {
  return kind === "long" && (await isAddOnMember(campaignId, meta.id, characterId));
}

/** Tells the campaign's screens to close the coffin on a rest it claimed. */
function onRest({ campaignId, characterId, sceneBy }: HookContext["onRest"]) {
  if (sceneBy === meta.id) sendCampaignSignal(campaignId, COFFIN, { characterId });
}

/**
 * At the start of a vampire's turn at Hunger 5, a frenzy save, sent once
 * however many DM screens hear the turn (R3, decision 0081).
 */
async function onTurnStartDM(turn: HookContext["onTurnStartDM"]) {
  const { campaignId, encounterId, round, participantId, characterId } = turn;
  if (!characterId) return;
  const meters = await readAddOnMeters(campaignId, meta.id, characterId);
  const hunger = meters[HUNGER];
  const frenzy = meters[FRENZY];
  if (!hunger?.applies || !frenzy?.applies) return;
  if (hunger.value < HUNGER_MAX || frenzy.value > 0) return;
  const key = `frenzy:${encounterId}:${String(round)}:${participantId}`;
  await requestRoll(
    frenzyCheck(campaignId, characterId, frenzy.id, { encounterId, key }),
  );
}

/** A character created as a vampire is turned at once (R1, decision 0079). */
async function onCharacterCreated({
  campaignId,
  characterId,
  choice,
}: HookContext["onCharacterCreated"]) {
  if (choice === true) await setAddOnMember(campaignId, meta.id, characterId, true);
}

/**
 * Crimson Thirst (plan crimson-thirst-addon): becoming a vampire, Hunger,
 * healing, frenzy and feeding. The coffin scene follows (0071).
 */
const crimsonThirst: AddOn = {
  ...meta,
  contractVersion: CONTRACT_VERSION,
  mechanics,
  drawsMeters: [HUNGER, FRENZY],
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
    portrait: FrenzyPortrait,
    encounterSection: VampireEncounterSection,
  },
  hooks: { restLimit, claimsRestScene, onRest, onCharacterCreated, onTurnStartDM },
};

export default crimsonThirst;
