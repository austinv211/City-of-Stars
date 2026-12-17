import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OpenRollRequest } from "@/core/hooks/useRollRequests";
import { RollRequestPopup } from "./RollRequestPopup";

const fx = vi.hoisted(() => ({
  requests: [] as unknown[],
  rollPool: vi.fn(() => Promise.resolve(15)),
  isDM: false,
  answer: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/core/hooks/useRollRequests", async (original) => ({
  ...(await original<typeof import("@/core/hooks/useRollRequests")>()),
  useRollRequests: () => fx.requests,
}));
vi.mock("@/core/context/CampaignContext", () => ({
  useCampaign: () => ({ campaign: { id: "camp" }, isDM: fx.isDM }),
}));
vi.mock("@/core/context/AuthContext", () => ({
  useAuth: () => ({ user: { id: "me" } }),
}));
vi.mock("@/core/lib/rollRequestsApi", () => ({ answerRollRequest: fx.answer }));
vi.mock("@/features/encounter/context/DiceContext", () => ({
  useDice: () => ({ rollPool: fx.rollPool }),
}));
vi.mock("../../hooks/useCharacterChecks", () => ({
  useCharacterChecks: () => ({
    abilities: {},
    saves: {
      wisdom: { mod: 3, proficient: true },
      dexterity: { mod: 2, proficient: false },
    },
    skills: [],
  }),
}));

function request(id: string, over: Partial<OpenRollRequest> = {}): OpenRollRequest {
  return {
    id,
    campaign_id: "camp",
    encounter_id: null,
    kind: "save",
    ability: "wisdom",
    skill: null,
    dice: null,
    advantage: "normal",
    message: "The whispers grow louder.",
    dc: 12,
    targets: [
      {
        id: `t-${id}`,
        request_id: id,
        character_id: "c1",
        status: "waiting",
        total: null,
        method: null,
        characterName: "Isolde",
        characterOwner: "me",
      },
    ],
    ...over,
  } as unknown as OpenRollRequest;
}

const dialog = () => screen.queryByRole("dialog");

/** Plan roll-request-popup; decision 0091. */
describe("RollRequestPopup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fx.requests = [];
    fx.isDM = false;
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("R1: a waiting roll opens on its own, with the roll, the character, the message and the DC", () => {
    fx.requests = [request("r1")];
    render(<RollRequestPopup />);
    const d = screen.getByRole("dialog", { name: "Roll for Isolde" });
    expect(
      within(d).getByText("The DM asks for a Wisdom saving throw"),
    ).toBeInTheDocument();
    expect(within(d).getByText("“The whispers grow louder.”")).toBeInTheDocument();
    expect(within(d).getByText("DC 12")).toBeInTheDocument();
  });

  it("R2: rolling uses the character's own modifier and answers the DM", async () => {
    fx.requests = [request("r1")];
    render(<RollRequestPopup />);
    await userEvent.click(screen.getByRole("button", { name: "Roll +3" }));
    expect(fx.rollPool).toHaveBeenCalledWith(
      expect.objectContaining({
        campaignId: "camp",
        characterName: "Isolde",
        pool: [{ sides: 20, count: 1 }],
        modifier: 3,
        rollType: "Wisdom saving throw",
      }),
    );
    expect(fx.answer).toHaveBeenCalledWith("t-r1", 12, 3, "app");
  });

  it("R2: table dice send the face the player typed, with the same modifier", async () => {
    fx.requests = [request("r1")];
    render(<RollRequestPopup />);
    await userEvent.click(screen.getByRole("button", { name: "Table dice" }));
    await userEvent.type(screen.getByLabelText("What the d20 shows"), "7");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(fx.answer).toHaveBeenCalledWith("t-r1", 7, 3, "table");
    expect(fx.rollPool).not.toHaveBeenCalled();
  });

  it("R2: an answer shows its result, then the pop-up closes", () => {
    vi.useFakeTimers();
    fx.requests = [request("r1")];
    const { rerender } = render(<RollRequestPopup />);
    const answered = request("r1");
    Object.assign(answered.targets[0], {
      status: "answered",
      total: 15,
      method: "app",
    });
    fx.requests = [answered];
    rerender(<RollRequestPopup />);
    expect(screen.getByText("You rolled 15 · Pass")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(dialog()).toBeNull();
  });

  it("R3: Later closes it; the banner keeps it, and Answer opens it again", async () => {
    fx.requests = [request("r1")];
    render(<RollRequestPopup />);
    await userEvent.click(screen.getByRole("button", { name: "Later" }));
    await waitFor(() => expect(dialog()).toBeNull());
    expect(
      screen.getByText("The DM is waiting on Isolde's Wisdom saving throw."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Answer" }));
    expect(screen.getByRole("dialog", { name: "Roll for Isolde" })).toBeInTheDocument();
  });

  it("R3: two requests come one after the other", () => {
    vi.useFakeTimers();
    fx.requests = [request("r1"), request("r2", { ability: "dexterity", message: "" })];
    const { rerender } = render(<RollRequestPopup />);
    expect(
      screen.getByText("The DM asks for a Wisdom saving throw"),
    ).toBeInTheDocument();
    const answered = request("r1");
    Object.assign(answered.targets[0], {
      status: "answered",
      total: 15,
      method: "app",
    });
    fx.requests = [answered, request("r2", { ability: "dexterity", message: "" })];
    rerender(<RollRequestPopup />);
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(
      screen.getByText("The DM asks for a Dexterity saving throw"),
    ).toBeInTheDocument();
  });

  it("R3: a new request opens it again after Later", async () => {
    fx.requests = [request("r1")];
    const { rerender } = render(<RollRequestPopup />);
    await userEvent.click(screen.getByRole("button", { name: "Later" }));
    await waitFor(() => expect(dialog()).toBeNull());
    fx.requests = [request("r1"), request("r2")];
    rerender(<RollRequestPopup />);
    expect(screen.getByRole("dialog", { name: "Roll for Isolde" })).toBeInTheDocument();
  });

  it("R1: nothing waiting, nothing shown", () => {
    const { container } = render(<RollRequestPopup />);
    expect(container).toBeEmptyDOMElement();
    expect(dialog()).toBeNull();
  });
});

/** Plan dm-powers-on-dm-routes R2; decision 0093. */
describe("RollRequestPopup: a DM who plays (R2)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fx.isDM = true;
  });

  it("R2: a roll asked of the DM's own character opens for them", () => {
    fx.requests = [request("r1")];
    render(<RollRequestPopup />);
    expect(screen.getByRole("dialog", { name: "Roll for Isolde" })).toBeInTheDocument();
  });

  it("R2: a roll asked of another player's character doesn't", () => {
    const theirs = request("r1");
    Object.assign(theirs.targets[0], { characterOwner: "someone-else" });
    fx.requests = [theirs];
    render(<RollRequestPopup />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
