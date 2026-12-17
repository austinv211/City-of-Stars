import { beforeEach, describe, expect, it, vi } from "vitest";
import { HungerPanel } from "./HungerPanel";

const sdk = vi.hoisted(() => ({
  member: false,
  isMember: vi.fn(() => Promise.resolve(false)),
  setMember: vi.fn(() => Promise.resolve()),
  meters: vi.fn(() =>
    Promise.resolve({
      hunger: { id: "m-hunger", value: 5, applies: true },
      frenzy: { id: "m-frenzy", value: 0, applies: true },
    }),
  ),
  requestRoll: vi.fn(() => Promise.resolve("req")),
  send: vi.fn(),
}));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  isAddOnMember: sdk.isMember,
  setAddOnMember: sdk.setMember,
  readAddOnMeters: sdk.meters,
  requestRoll: sdk.requestRoll,
  sendCampaignSignal: sdk.send,
}));

const { default: crimsonThirst } = await import("./index");

/** Plan crimson-thirst-addon R1, R2, R8; decisions 0074, 0077, 0079. */
describe("Crimson Thirst on the sheet (plan sheet-addon-polish)", () => {
  it("R1 (0086): the Vampire panel sits at the top of the sheet", () => {
    expect(crimsonThirst.slots?.sheetTop).toBe(HungerPanel);
    expect(crimsonThirst.slots?.sheetPanel).toBeUndefined();
  });
});

describe("Crimson Thirst module", () => {

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("R2: Hunger runs 0 to 5, starts at 1 and applies to vampires only", () => {
    expect(crimsonThirst.mechanics.meters).toContainEqual(
      expect.objectContaining({
        key: "hunger",
        scope: "character",
        min_value: 0,
        max_value: 5,
        start_value: 1,
        members: true,
      }),
    );
    expect(crimsonThirst.drawsMeters).toEqual(["hunger", "frenzy"]);
  });

  it("R8: healing costs 1 Hunger, is the player's to use and needs no approval", () => {
    expect(crimsonThirst.mechanics.abilities).toContainEqual(
      expect.objectContaining({
        key: "heal",
        who: "player",
        cost_meter: "hunger",
        cost_amount: 1,
        heals: true,
        members: true,
      }),
    );
  });

  it("R8: a vampire's rests heal nothing; anyone else's heal as usual", async () => {
    const ctx = { campaignId: "c", characterId: "me" };
    sdk.isMember.mockResolvedValueOnce(true);
    expect(await crimsonThirst.hooks?.restLimit?.(ctx)).toBe(
      "A vampire heals only with Hunger.",
    );
    expect(sdk.isMember).toHaveBeenCalledWith("c", "crimson-thirst", "me");
    sdk.isMember.mockResolvedValueOnce(false);
    expect(await crimsonThirst.hooks?.restLimit?.(ctx)).toBeNull();
  });

  it("R1: a character created as a vampire is turned; any other is left alone", async () => {
    await crimsonThirst.hooks?.onCharacterCreated?.({
      campaignId: "c",
      characterId: "new",
      choice: true,
    });
    expect(sdk.setMember).toHaveBeenCalledWith("c", "crimson-thirst", "new", true);
    sdk.setMember.mockClear();
    await crimsonThirst.hooks?.onCharacterCreated?.({
      campaignId: "c",
      characterId: "new",
      choice: undefined,
    });
    expect(sdk.setMember).not.toHaveBeenCalled();
  });

  it("R1: players can start as a vampire only when the DM allows it (off by default)", () => {
    expect(crimsonThirst.settings?.players_may_join).toMatchObject({
      kind: "boolean",
      default: false,
    });
  });

  it("R4: frenzy is a vampire's own on/off meter, off to begin with", () => {
    expect(crimsonThirst.mechanics.meters).toContainEqual(
      expect.objectContaining({
        key: "frenzy",
        scope: "character",
        min_value: 0,
        max_value: 1,
        start_value: 0,
        members: true,
      }),
    );
  });

  const turn = {
    campaignId: "c",
    encounterId: "e",
    round: 3,
    participantId: "p",
    characterId: "me",
  };

  it("R3: a turn at Hunger 5 sends one keyed DC 15 Wisdom save that frenzies on a failure", async () => {
    await crimsonThirst.hooks?.onTurnStartDM?.(turn);
    expect(sdk.meters).toHaveBeenCalledWith("c", "crimson-thirst", "me");
    expect(sdk.requestRoll).toHaveBeenCalledWith(
      expect.objectContaining({
        campaignId: "c",
        characterIds: ["me"],
        encounterId: "e",
        kind: "save",
        ability: "wisdom",
        dc: 15,
        showDc: true,
        key: "frenzy:e:3:p",
        onFail: { meter_id: "m-frenzy", value: 1 },
      }),
    );
  });

  it("R3: no check below Hunger 5, while frenzied, for non-vampires or monsters", async () => {
    const cases = [
      {
        hunger: { id: "h", value: 4, applies: true },
        frenzy: { id: "f", value: 0, applies: true },
      },
      {
        hunger: { id: "h", value: 5, applies: true },
        frenzy: { id: "f", value: 1, applies: true },
      },
      {
        hunger: { id: "h", value: 5, applies: false },
        frenzy: { id: "f", value: 0, applies: false },
      },
    ];
    for (const meters of cases) {
      sdk.meters.mockResolvedValueOnce(meters);
      await crimsonThirst.hooks?.onTurnStartDM?.(turn);
    }
    await crimsonThirst.hooks?.onTurnStartDM?.({ ...turn, characterId: null });
    expect(sdk.requestRoll).not.toHaveBeenCalled();
  });
});

/** Plan crimson-thirst-addon R10; decisions 0084, 0085. */
describe("the coffin rest", () => {
  const rest = { campaignId: "c", characterId: "me" };
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("R10: claims a vampire's long rest, not a short rest or anyone else's", async () => {
    const claims = crimsonThirst.hooks?.claimsRestScene;
    sdk.isMember.mockResolvedValue(true);
    expect(await claims?.({ ...rest, kind: "long" })).toBe(true);
    expect(await claims?.({ ...rest, kind: "short" })).toBe(false);
    sdk.isMember.mockResolvedValue(false);
    expect(await claims?.({ ...rest, kind: "long" })).toBe(false);
  });

  it("R10: tells the campaign's screens to play the coffin only for a rest it claimed", async () => {
    await crimsonThirst.hooks?.onRest?.({ ...rest, kind: "long", sceneBy: "crimson-thirst" });
    expect(sdk.send).toHaveBeenCalledWith("c", "coffin", { characterId: "me" });
    sdk.send.mockClear();
    await crimsonThirst.hooks?.onRest?.({ ...rest, kind: "long", sceneBy: null });
    await crimsonThirst.hooks?.onRest?.({ ...rest, kind: "long", sceneBy: "wild-forms" });
    expect(sdk.send).not.toHaveBeenCalled();
  });
});
