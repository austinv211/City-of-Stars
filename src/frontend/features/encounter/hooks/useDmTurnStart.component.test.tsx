import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useDmTurnStart } from "./useDmTurnStart";

const env = vi.hoisted(() => ({
  isDM: true,
  run: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/core/context/CampaignContext", () => ({
  useCampaign: () => ({ isDM: env.isDM }),
}));
vi.mock("@/core/addons/useAddOnHooks", () => ({
  useAddOnHooks: () => env.run,
}));
vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => Promise.resolve({ data: { character_id: "char-b" } }),
        }),
      }),
    }),
  },
}));

const enc = (participant: string | null, round = 1) => ({
  id: "e",
  campaign_id: "c",
  round,
  current_participant_id: participant,
});

/** Plan crimson-thirst-addon R3; decision 0081: the turn-start check runs from the DM's screens. */
describe("useDmTurnStart", () => {
  beforeEach(() => {
    env.isDM = true;
    vi.clearAllMocks();
  });

  it("R3: a DM screen hears each new turn, not the one it opened on", async () => {
    const { rerender } = renderHook(({ e }) => useDmTurnStart(e), {
      initialProps: { e: enc("a") },
    });
    expect(env.run).not.toHaveBeenCalled();
    rerender({ e: enc("b") });
    await waitFor(() => {
      expect(env.run).toHaveBeenCalledWith("onTurnStartDM", {
        campaignId: "c",
        encounterId: "e",
        round: 1,
        participantId: "b",
        characterId: "char-b",
      });
    });
    rerender({ e: enc("b") });
    expect(env.run).toHaveBeenCalledTimes(1);
  });

  it("R3: the fight's first turn counts when the screen opened before it began", async () => {
    const { rerender } = renderHook(({ e }) => useDmTurnStart(e), {
      initialProps: { e: enc(null, 0) },
    });
    rerender({ e: enc("a", 1) });
    await waitFor(() => {
      expect(env.run).toHaveBeenCalledWith(
        "onTurnStartDM",
        expect.objectContaining({ participantId: "a", round: 1 }),
      );
    });
  });

  it("R3: a player's screen hears nothing", async () => {
    env.isDM = false;
    const { rerender } = renderHook(({ e }) => useDmTurnStart(e), {
      initialProps: { e: enc("a") },
    });
    rerender({ e: enc("b") });
    await new Promise((r) => setTimeout(r, 0));
    expect(env.run).not.toHaveBeenCalled();
  });
});
