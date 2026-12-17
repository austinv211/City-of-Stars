import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HungerPanel } from "./HungerPanel";

const sdk = vi.hoisted(() => ({
  isDM: false,
  member: true,
  hunger: 1,
  frenzy: 0,
  art: null as string | null,
  requestRoll: vi.fn(() => Promise.resolve("req")),
  upload: vi.fn(() => Promise.resolve("https://img/frenzy.png")),
  save: vi.fn(() => Promise.resolve()),
  use: vi.fn(() => Promise.resolve({ status: "applied" })),
  setValue: vi.fn(() => Promise.resolve()),
  setMember: vi.fn(() => Promise.resolve()),
  rollHitDice: vi.fn(() => Promise.resolve(7)),
}));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useIsDM: () => sdk.isDM,
  useCharacterBasics: () => ({
    name: "Isolde",
    level: 3,
    walkSpeed: 30,
    wisdomMod: 0,
    proficiency: 2,
    transformation: null,
    hitDie: 10,
    conMod: 2,
  }),
  useAddOnMechanics: () => ({
    loading: false,
    meter: (key: string) => ({ id: `m-${key}`, max_value: 5 }),
    ability: () => ({ id: "heal" }),
    appliesTo: () => sdk.member,
    value: (key: string) => (key === "frenzy" ? sdk.frenzy : sdk.hunger),
    openRequest: () => null,
    use: sdk.use,
    setValue: sdk.setValue,
  }),
  setAddOnMember: sdk.setMember,
  useHitDiceRoll: () => sdk.rollHitDice,
  requestRoll: sdk.requestRoll,
  uploadCharacterImage: sdk.upload,
  useCharacterAddOnData: () => ({
    data: { art: sdk.art },
    loaded: true,
    save: sdk.save,
  }),
}));

function setup(canEdit = true) {
  render(<HungerPanel campaignId="c" characterId="me" canEdit={canEdit} />);
}

/** Plan crimson-thirst-addon R1, R2, R8, R12; decisions 0074, 0075, 0077, 0078. */
describe("HungerPanel", () => {
  beforeEach(() => {
    sdk.isDM = false;
    sdk.member = true;
    sdk.hunger = 1;
    sdk.frenzy = 0;
    sdk.art = null;
    vi.clearAllMocks();
  });

  it("R2: a vampire's sheet shows Hunger as five drops, filled to the value", () => {
    sdk.hunger = 3;
    setup();
    const meter = screen.getByRole("meter", { name: "Hunger" });
    expect(meter).toHaveAttribute("aria-valuenow", "3");
    expect(meter).toHaveAttribute("aria-valuemax", "5");
    expect(meter.querySelectorAll("[data-filled=true]")).toHaveLength(3);
    expect(screen.getByText("Hunger 3 / 5")).toBeInTheDocument();
  });

  it("R2: at 5 it warns of the frenzy save each turn", () => {
    sdk.hunger = 5;
    setup();
    expect(
      screen.getByText("Frenzy save each turn (DC 15 Wisdom)"),
    ).toBeInTheDocument();
  });

  it("R8, R4 (0088): healing throws one Hit Die + CON on the dice roller and raises Hunger", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Heal: +1 Hunger" }));
    expect(sdk.rollHitDice).toHaveBeenCalledWith({
      campaignId: "c",
      characterName: "Isolde",
      count: 1,
      hitDie: 10,
      conMod: 2,
      label: "Heal (Hunger)",
    });
    expect(sdk.use).toHaveBeenCalledWith("heal", "me", { heal: 7 });
    expect(await screen.findByRole("status")).toHaveTextContent("Healed 7 HP.");
  });

  it("R8: at Hunger 5 there's no healing until they feed", () => {
    sdk.hunger = 5;
    setup();
    expect(screen.getByRole("button", { name: "Heal: +1 Hunger" })).toBeDisabled();
    expect(screen.getByText("Hunger is full: feed first.")).toBeInTheDocument();
  });

  it("R8: rests heal nothing, and the sheet says so", () => {
    setup();
    expect(screen.getByText(/rests restore no HP or Hit Dice/i)).toBeInTheDocument();
  });

  it("R2: only the DM changes Hunger by hand", async () => {
    setup();
    expect(screen.queryByRole("button", { name: "Raise Hunger" })).toBeNull();
    sdk.isDM = true;
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Raise Hunger" }));
    expect(sdk.setValue).toHaveBeenCalledWith("hunger", "me", 2);
  });

  it("R1: the DM turns a character who isn't a vampire, and cures one who is", async () => {
    sdk.isDM = true;
    sdk.member = false;
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Turn into a vampire" }));
    expect(sdk.setMember).toHaveBeenCalledWith("c", "crimson-thirst", "me", true);
    sdk.member = true;
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Cure Isolde" }));
    expect(sdk.setMember).toHaveBeenCalledWith("c", "crimson-thirst", "me", false);
  });

  it("R1: players see nothing on a character who isn't a vampire", () => {
    sdk.member = false;
    const { container } = render(
      <HungerPanel campaignId="c" characterId="me" canEdit />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("R12: someone who can't edit the sheet sees Hunger but no buttons", () => {
    setup(false);
    expect(screen.getByRole("meter", { name: "Hunger" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

/** Plan crimson-thirst-addon R3, R4, R9; decisions 0076, 0080, 0081. */
describe("HungerPanel: frenzy", () => {
  beforeEach(() => {
    sdk.isDM = false;
    sdk.member = true;
    sdk.hunger = 1;
    sdk.frenzy = 0;
    sdk.art = null;
    vi.clearAllMocks();
  });

  it("R4: a frenzied vampire's sheet says what frenzy means and how it ends", () => {
    sdk.hunger = 5;
    sdk.frenzy = 1;
    setup();
    expect(screen.getByRole("status", { name: "Frenzied" })).toHaveTextContent(
      "Attack the nearest creature with blood, and feed fully if you can. It ends when you feed or the DM ends it.",
    );
  });

  it("R4: only the DM ends a frenzy", async () => {
    sdk.frenzy = 1;
    setup();
    expect(
      screen.queryByRole("button", { name: "End the frenzy" }),
    ).not.toBeInTheDocument();
    sdk.isDM = true;
    cleanup();
    setup();
    await userEvent.click(screen.getByRole("button", { name: "End the frenzy" }));
    expect(sdk.setValue).toHaveBeenCalledWith("frenzy", "me", 0);
  });

  it("R3: the DM calls for a frenzy check whenever they like; a failure frenzies", async () => {
    setup();
    expect(
      screen.queryByRole("button", { name: "Call for a frenzy check" }),
    ).not.toBeInTheDocument();
    sdk.isDM = true;
    cleanup();
    setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Call for a frenzy check" }),
    );
    expect(sdk.requestRoll).toHaveBeenCalledWith(
      expect.objectContaining({
        campaignId: "c",
        characterIds: ["me"],
        kind: "save",
        ability: "wisdom",
        dc: 15,
        showDc: true,
        onFail: { meter_id: "m-frenzy", value: 1 },
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Frenzy check sent to Isolde.",
    );
  });

  it("R9: the player sets a frenzy portrait, and can take it off", async () => {
    setup();
    const file = new File(["x"], "f.png", { type: "image/png" });
    await userEvent.upload(screen.getByLabelText("Set frenzy portrait"), file);
    expect(sdk.upload).toHaveBeenCalledWith("me", "frenzy", file);
    expect(sdk.save).toHaveBeenCalledWith({ art: "https://img/frenzy.png" });
    sdk.art = "https://img/frenzy.png";
    cleanup();
    setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Remove the frenzy portrait" }),
    );
    expect(sdk.save).toHaveBeenLastCalledWith({ art: null });
  });
});
