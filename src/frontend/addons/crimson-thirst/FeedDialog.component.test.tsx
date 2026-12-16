import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Combatant, VampireFeed } from "@/addons/sdk";
import { FeedDialog } from "./FeedDialog";

const sdk = vi.hoisted(() => {
  const requests: Record<string, { details: unknown } | null> = {};
  return {
    isDM: false,
    hunger: 3,
    frenzy: 0,
    hp: 22,
    fight: null as { id: string; combatants: Combatant[] } | null,
    feeds: [] as VampireFeed[],
    requests,
    use: vi.fn(() => Promise.resolve({ status: "requested" })),
    deep: vi.fn(() => Promise.resolve()),
    stop: vi.fn(() => Promise.resolve()),
    roll: vi.fn(() => Promise.resolve(10)),
  };
});

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useIsDM: () => sdk.isDM,
  useCharacterBasics: () => ({
    name: "Isolde",
    level: 3,
    hpCurrent: sdk.hp,
    hpMax: 28,
    walkSpeed: 30,
    wisdomMod: 1,
    wisdomSave: 1,
    proficiency: 2,
    transformation: null,
    hitDie: 10,
    conMod: 2,
  }),
  useAddOnMechanics: () => ({
    loading: false,
    meter: (key: string) => ({ id: `m-${key}` }),
    ability: (key: string) => ({ id: key }),
    appliesTo: () => true,
    value: (key: string) => (key === "frenzy" ? sdk.frenzy : sdk.hunger),
    openRequest: (key: string) => sdk.requests[key] ?? null,
    use: sdk.use,
    setValue: vi.fn(),
  }),
  readFight: () => Promise.resolve(sdk.fight),
  useFeeds: () => ({ feeds: sdk.feeds, loaded: true }),
  feedDeep: sdk.deep,
  feedStop: sdk.stop,
  useSaveRoll: () => ({ roll: sdk.roll, table: vi.fn() }),
}));

const combatant = (over: Partial<Combatant>): Combatant => ({
  id: "goblin",
  name: "Goblin",
  size: "Small",
  hpCurrent: 7,
  characterId: null,
  ...over,
});

const feed = (over: Partial<VampireFeed>): VampireFeed => ({
  id: "f1",
  campaign_id: "c",
  addon_id: "crimson-thirst",
  character_id: "me",
  participant_id: "bandit",
  victim_name: "Bandit",
  size: "Medium",
  cap: 2,
  frenzied: false,
  status: "light",
  blood: null,
  created_at: new Date().toISOString(),
  ...over,
});

function setup() {
  render(<FeedDialog campaignId="c" characterId="me" open onOpenChange={vi.fn()} />);
}

function reset() {
  cleanup();
  Object.assign(sdk, {
    isDM: false,
    hunger: 3,
    frenzy: 0,
    hp: 22,
    feeds: [],
    requests: {},
  });
  sdk.fight = {
    id: "e",
    combatants: [
      combatant({ id: "self", name: "Isolde", characterId: "me", size: "Medium" }),
      combatant({}),
      combatant({ id: "bandit", name: "Bandit", size: "Medium" }),
      combatant({ id: "ogre", name: "Ogre", size: null }),
      combatant({ id: "down", name: "Wolf", hpCurrent: 0 }),
    ],
  };
  vi.clearAllMocks();
}

/** Plan crimson-thirst-addon R5–R7, R12; decisions 0082, 0083. */
describe("FeedDialog: choosing a victim", () => {
  beforeEach(reset);

  it("R5: in a fight, the player picks a combatant and asks the DM", async () => {
    setup();
    const victims = await screen.findByRole("radiogroup", { name: "Victim" });
    expect(victims).toHaveTextContent("GoblinSmall · Light only");
    expect(victims).toHaveTextContent("BanditMedium · Up to 2 Hunger");
    expect(victims).not.toHaveTextContent("Isolde");
    expect(victims).not.toHaveTextContent("Wolf");
    await userEvent.click(screen.getByRole("radio", { name: /Bandit/ }));
    await userEvent.click(screen.getByRole("button", { name: "Ask the DM to feed" }));
    expect(sdk.use).toHaveBeenCalledWith("feed", "me", { participant: "bandit" });
  });

  it("R5: a combatant with no size asks the player for one", async () => {
    setup();
    await userEvent.click(await screen.findByRole("radio", { name: /Ogre/ }));
    await userEvent.click(screen.getByRole("radio", { name: "Large or bigger" }));
    await userEvent.click(screen.getByRole("button", { name: "Ask the DM to feed" }));
    expect(sdk.use).toHaveBeenCalledWith("feed", "me", {
      participant: "ogre",
      size: "Large",
    });
  });

  it("R5: outside a fight, the player names the victim and picks a size", async () => {
    sdk.fight = null;
    setup();
    await userEvent.type(await screen.findByLabelText("Who"), "A city guard");
    await userEvent.click(screen.getByRole("radio", { name: "Medium" }));
    await userEvent.click(screen.getByRole("button", { name: "Ask the DM to feed" }));
    expect(sdk.use).toHaveBeenCalledWith("feed", "me", {
      name: "A city guard",
      size: "Medium",
    });
  });

  it("R5: at Hunger 0 there is nothing to feed", async () => {
    sdk.hunger = 0;
    setup();
    expect(
      await screen.findByText("Hunger is 0: nothing to feed."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ask the DM to feed" })).toBeNull();
  });

  it("R5: while the DM decides, the player waits", () => {
    sdk.requests = {
      feed: { details: { summary: "on Bandit (Medium, up to 2 Hunger)" } },
    };
    setup();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Feeding on Bandit (Medium, up to 2 Hunger): waiting for the DM.",
    );
  });
});

describe("FeedDialog: after the DM approves", () => {
  beforeEach(reset);

  it("R5: after the light feed the player can drink deep", async () => {
    sdk.feeds = [feed({})];
    setup();
    expect(
      screen.getByText("Drink deep for 1 more Hunger? Bandit drops to 0 HP, dying."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Drink deep" }));
    expect(sdk.deep).toHaveBeenCalledWith("f1");
  });

  it("R6: stopping takes a Wisdom save, DC 10 + Hunger, with disadvantage below half HP", async () => {
    sdk.feeds = [feed({})];
    sdk.hp = 11;
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Stop (Wisdom save)" }));
    const save = screen.getByRole("region", { name: "Wisdom save to stop" });
    expect(save).toHaveTextContent("DC 13");
    expect(save).toHaveTextContent("With disadvantage");
    sdk.roll.mockResolvedValueOnce(14);
    await userEvent.click(screen.getByRole("button", { name: "Roll +1" }));
    expect(sdk.roll).toHaveBeenCalledWith(
      expect.objectContaining({ modifier: 1, disadvantage: true, encounterId: "e" }),
    );
    expect(sdk.stop).toHaveBeenCalledWith("f1");
    expect(sdk.deep).not.toHaveBeenCalled();
  });

  it("R6: a failed stopping save means drinking deep", async () => {
    sdk.feeds = [feed({})];
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Stop (Wisdom save)" }));
    sdk.roll.mockResolvedValueOnce(9);
    await userEvent.click(screen.getByRole("button", { name: "Roll +1" }));
    expect(sdk.deep).toHaveBeenCalledWith("f1");
    expect(sdk.stop).not.toHaveBeenCalled();
  });

  it("R6: a frenzied vampire can't stop", () => {
    sdk.feeds = [feed({ frenzied: true })];
    setup();
    expect(screen.getByText("In frenzy you can't stop.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Stop (Wisdom save)" })).toBeNull();
  });

  it("R7: while the victim of a deep feed is dying, the vampire can offer their blood", async () => {
    sdk.feeds = [feed({ status: "deep" })];
    setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Give Bandit your blood" }),
    );
    expect(sdk.use).toHaveBeenCalledWith("blood", "me", { feed: "f1" });
  });

  it("R7: once given, the blood's rule is spelled out", () => {
    sdk.feeds = [feed({ status: "deep", blood: "given" })];
    setup();
    expect(
      screen.getByText("If Bandit dies, they rise as a vampire."),
    ).toBeInTheDocument();
  });
});
