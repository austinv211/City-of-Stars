import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { VampireFeed } from "@/addons/sdk";
import { SiredVictims } from "./FeedControls";
import { VampireEncounterSection } from "./VampireEncounterSection";

const sdk = vi.hoisted(() => ({
  isDM: true,
  member: true,
  feeds: [] as VampireFeed[],
  outcome: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useIsDM: () => sdk.isDM,
  useFeeds: () => ({ feeds: sdk.feeds, loaded: true }),
  feedBloodOutcome: sdk.outcome,
  useAddOnMechanics: () => ({
    meter: (key: string) => ({ id: `m-${key}` }),
    appliesTo: () => sdk.member,
    value: () => 2,
  }),
}));

const given: VampireFeed = {
  id: "f1",
  campaign_id: "c",
  addon_id: "crimson-thirst",
  character_id: "isolde",
  participant_id: "corin",
  victim_name: "Corin",
  size: "Medium",
  cap: 2,
  frenzied: false,
  status: "deep",
  blood: "given",
  created_at: "",
};

/** Plan crimson-thirst-addon R5, R7; decision 0082. */
describe("feeding controls", () => {
  beforeEach(() => {
    cleanup();
    Object.assign(sdk, { isDM: true, member: true, feeds: [given] });
    vi.clearAllMocks();
  });

  it("R7: the DM says whether a victim given blood died, and so rises", async () => {
    render(<SiredVictims campaignId="c" characterId="isolde" />);
    await userEvent.click(screen.getByRole("button", { name: "They died" }));
    expect(sdk.outcome).toHaveBeenCalledWith("f1", true);
  });

  it("R7: players see no such card", () => {
    sdk.isDM = false;
    render(<SiredVictims campaignId="c" characterId="isolde" />);
    expect(screen.queryByRole("button", { name: "They died" })).toBeNull();
  });

  it("R5: in a fight, a vampire's quick reference offers Feed to their owner", () => {
    render(<VampireEncounterSection campaignId="c" characterId="isolde" canEdit />);
    expect(screen.getByRole("button", { name: "Feed" })).toBeInTheDocument();
    cleanup();
    render(
      <VampireEncounterSection campaignId="c" characterId="isolde" canEdit={false} />,
    );
    expect(screen.queryByRole("button", { name: "Feed" })).toBeNull();
    cleanup();
    sdk.member = false;
    render(<VampireEncounterSection campaignId="c" characterId="isolde" canEdit />);
    expect(screen.queryByRole("region", { name: "Vampire" })).toBeNull();
  });
});
