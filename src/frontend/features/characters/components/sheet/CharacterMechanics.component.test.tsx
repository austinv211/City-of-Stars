import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Ability, AbilityRequest, Meter, MeterValue } from "@/core/lib/mechanics";
import { CharacterMechanics } from "./CharacterMechanics";

const will: Meter = {
  id: "will",
  campaign_id: "c",
  scope: "character",
  name: "Will of the Void",
  description: "The Void's hold on you.",
  icon: "eye",
  color: "indigo",
  min_value: 0,
  max_value: 5,
  start_value: 0,
  enabled: true,
  position: 1,
  created_at: "",
  addon_id: null,
  addon_key: null,
  all_characters: true,
  character_ids: [],
};
const party: Meter = {
  ...will,
  id: "align",
  scope: "party",
  name: "Void Alignment",
  max_value: 10,
};

const ability = (p: Partial<Ability>): Ability => ({
  id: "jump",
  campaign_id: "c",
  name: "Jump-Cut",
  description: "Teleport via a jump-cut.",
  cost_meter_id: "will",
  cost_amount: 2,
  who: "approval",
  slot: "bonus",
  all_characters: true,
  character_ids: [],
  enabled: true,
  position: 0,
  created_at: "",
  addon_id: null,
  addon_key: null,
  requires_meter_id: null,
  requires_value: null,
  transforms: false,
  targets_others: false,
  spell_slot: null,
  concentration: false,
  heals: false,
  effect: null,
  ...p,
});

const values: MeterValue[] = [
  {
    id: "v",
    meter_id: "will",
    character_id: "me",
    value: 2,
    notes: "Heard the static",
    updated_at: "",
  },
];

function setup(p: Partial<Parameters<typeof CharacterMechanics>[0]> = {}) {
  const onUse = vi.fn(() => Promise.resolve({ status: "requested" as const }));
  const onSetValue = vi.fn(() => Promise.resolve());
  const onWithdraw = vi.fn(() => Promise.resolve());
  render(
    <CharacterMechanics
      characterId="me"
      meters={[party, will]}
      abilities={[ability({})]}
      values={values}
      requests={[]}
      canUse
      isDM={false}
      onUse={onUse}
      onSetValue={onSetValue}
      onWithdraw={onWithdraw}
      {...p}
    />,
  );
  return { onUse, onSetValue, onWithdraw };
}

describe("CharacterMechanics", () => {
  it("R3: shows the character's own meters with value and notes, not party meters", () => {
    setup();
    expect(screen.getByRole("meter", { name: "Will of the Void" })).toHaveAttribute(
      "aria-valuenow",
      "2",
    );
    expect(screen.queryByRole("meter", { name: "Void Alignment" })).toBeNull();
    expect(screen.getByText("Heard the static")).toBeInTheDocument();
  });

  it("Wild Forms R6: an ability that takes a form isn't offered here; its add-on draws it", () => {
    setup({
      abilities: [
        ability({}),
        ability({ id: "ult", name: "Ultimate form", transforms: true }),
      ],
    });
    expect(screen.getByRole("button", { name: "Use Jump-Cut" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Use Ultimate form" })).toBeNull();
  });

  it("Crimson Thirst R1: a meter for chosen characters shows only on theirs (0077)", () => {
    setup({ meters: [{ ...will, all_characters: false, character_ids: ["other"] }] });
    expect(screen.queryByRole("meter", { name: "Will of the Void" })).toBeNull();
    cleanup();
    setup({ meters: [{ ...will, all_characters: false, character_ids: ["me"] }] });
    expect(screen.getByRole("meter", { name: "Will of the Void" })).toBeInTheDocument();
  });

  it("Crimson Thirst R8: a healing ability isn't offered here; its add-on draws it (0078)", () => {
    setup({
      abilities: [
        ability({}),
        ability({ id: "heal", name: "Heal with Hunger", heals: true }),
      ],
    });
    expect(screen.getByRole("button", { name: "Use Jump-Cut" })).toBeInTheDocument();
    expect(screen.queryByText("Heal with Hunger")).toBeNull();
  });

  it("Crimson Thirst R5: Feed isn't offered here; its add-on draws it (0083)", () => {
    setup({
      abilities: [ability({}), ability({ id: "feed", name: "Feed", effect: "feed" })],
    });
    expect(screen.getByRole("button", { name: "Use Jump-Cut" })).toBeInTheDocument();
    expect(screen.queryByText("Feed")).toBeNull();
  });

  it("R7: a player's use says what it will cost and that the DM decides", async () => {
    const { onUse } = setup();
    await userEvent.click(screen.getByRole("button", { name: "Use Jump-Cut" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/Will of the Void 2 → 4/)).toBeInTheDocument();
    expect(within(dialog).getByText(/The DM approves it first/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Ask the DM" }));
    expect(onUse).toHaveBeenCalledWith("jump");
    expect(await screen.findByText(/Waiting for the DM/)).toBeInTheDocument();
  });

  it("R7: an open request shows as waiting and can't be sent twice", () => {
    const open: AbilityRequest = {
      id: "r",
      campaign_id: "c",
      ability_id: "jump",
      character_id: "me",
      requested_by: "u",
      status: "open",
      created_at: "",
      answered_at: null,
      answered_by: null,
      details: null,
    };
    setup({ requests: [open] });
    expect(screen.getByText(/Waiting for the DM/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Use Jump-Cut" })).toBeNull();
  });

  it("R4: DM-only abilities and ones for other characters aren't offered to the player", () => {
    setup({
      abilities: [
        ability({ id: "a", name: "Director's Cut", who: "dm" }),
        ability({
          id: "b",
          name: "Guest Star",
          all_characters: false,
          character_ids: ["other"],
        }),
      ],
    });
    expect(screen.getByText("Director's Cut")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Use Director's Cut" })).toBeNull();
    expect(screen.queryByText("Guest Star")).toBeNull();
  });

  it("R7: the DM sets the value by hand and uses abilities directly", async () => {
    const { onSetValue, onUse } = setup({ isDM: true });
    await userEvent.click(
      screen.getByRole("button", { name: "Raise Will of the Void" }),
    );
    expect(onSetValue).toHaveBeenCalledWith("will", 3);
    await userEvent.click(screen.getByRole("button", { name: "Use Jump-Cut" }));
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Use now" }),
    );
    expect(onUse).toHaveBeenCalledWith("jump");
  });

  it("R7: players can't change values by hand", () => {
    setup();
    expect(screen.queryByRole("button", { name: "Raise Will of the Void" })).toBeNull();
  });
});

describe("CharacterMechanics: withdraw (#60)", () => {
  it("#60 R3: a waiting request can be withdrawn from the list", async () => {
    const { onWithdraw } = setup({
      requests: [
        {
          id: "req-1",
          campaign_id: "c",
          ability_id: "jump",
          character_id: "me",
          requested_by: "u",
          status: "open",
          created_at: "",
          answered_at: null,
          answered_by: null,
          details: null,
        },
      ],
    });
    expect(screen.getByText("Waiting for the DM")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Withdraw the Jump-Cut request" }),
    );
    expect(onWithdraw).toHaveBeenCalledWith("req-1");
  });
});

describe("CharacterMechanics: empty", () => {
  it("R11: with no mechanics for this character, nothing shows", () => {
    const { container } = render(
      <CharacterMechanics
        characterId="me"
        meters={[party]}
        abilities={[]}
        values={[]}
        requests={[]}
        canUse
        isDM={false}
        onUse={vi.fn()}
        onSetValue={vi.fn()}
        onWithdraw={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
