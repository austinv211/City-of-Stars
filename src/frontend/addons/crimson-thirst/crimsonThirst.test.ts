import { beforeEach, describe, expect, it, vi } from "vitest";

const sdk = vi.hoisted(() => ({
  member: false,
  isMember: vi.fn(() => Promise.resolve(false)),
  setMember: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  isAddOnMember: sdk.isMember,
  setAddOnMember: sdk.setMember,
}));

const { default: crimsonThirst } = await import("./index");

/** Plan crimson-thirst-addon R1, R2, R8; decisions 0074, 0077, 0079. */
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
    expect(crimsonThirst.drawsMeters).toEqual(["hunger"]);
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
    await crimsonThirst.hooks?.onCharacterCreated?.({ campaignId: "c", characterId: "new", choice: true });
    expect(sdk.setMember).toHaveBeenCalledWith("c", "crimson-thirst", "new", true);
    sdk.setMember.mockClear();
    await crimsonThirst.hooks?.onCharacterCreated?.({ campaignId: "c", characterId: "new", choice: undefined });
    expect(sdk.setMember).not.toHaveBeenCalled();
  });

  it("R1: players can start as a vampire only when the DM allows it (off by default)", () => {
    expect(crimsonThirst.settings?.players_may_join).toMatchObject({ kind: "boolean", default: false });
  });
});
