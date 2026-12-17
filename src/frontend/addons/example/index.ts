import { CONTRACT_VERSION, type AddOn, type HookContext } from "@/addons/sdk";
import { meta } from "./meta";
import {
  Badge,
  CampaignPanel,
  CreatorStep,
  EncounterSection,
  Portrait,
  Settings,
  SheetPanel,
  SheetTop,
} from "./slots";

/**
 * The test add-on (R10). It fills every slot and answers every hook, so a
 * contract change that breaks add-ons fails `registry.test.ts`.
 */

/** Hook calls, for tests. */
export const calls: { name: string; ctx: unknown }[] = [];
const record =
  <K extends keyof HookContext>(name: K) =>
  (ctx: HookContext[K]) => {
    calls.push({ name, ctx });
  };

const example: AddOn = {
  ...meta,
  contractVersion: CONTRACT_VERSION,
  mechanics: {
    meters: [
      {
        key: "focus",
        scope: "character",
        name: "Focus",
        max_value: 5,
        start_value: 2,
        color: "teal",
      },
    ],
    abilities: [
      {
        key: "surge",
        name: "Surge",
        cost_meter: "focus",
        cost_amount: 1,
        who: "player",
      },
    ],
    triggers: [{ event_kind: "long_rest", effect: "reset_max", target_meter: "focus" }],
  },
  slots: {
    sheetPanel: SheetPanel,
    sheetTop: SheetTop,
    characterBadge: Badge,
    encounterSection: EncounterSection,
    campaignPanel: CampaignPanel,
    settings: Settings,
    creatorStep: CreatorStep,
    portrait: Portrait,
  },
  hooks: {
    onRest: record("onRest"),
    onTurnStart: record("onTurnStart"),
    onAbilityUsed: record("onAbilityUsed"),
    characterPortrait: () => undefined,
  },
  settings: { loud: { kind: "boolean", label: "Loud mode", default: false } },
};

export default example;
