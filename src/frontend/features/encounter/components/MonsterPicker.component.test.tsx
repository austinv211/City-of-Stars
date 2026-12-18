import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MonsterPicker, type CustomMonster } from "./MonsterPicker";

/** Plan monster-picker-refactor R1 (#61): what the DM's monster picker does. */

const lib = vi.hoisted(() => ({
  addCustom: vi.fn(() => Promise.resolve()),
  remove: vi.fn(() => Promise.resolve()),
  saveSrd: vi.fn(() => Promise.resolve()),
  busy: null as string | null,
}));

vi.mock("@/core/context/CampaignContext", () => ({
  useCampaign: () => ({ campaign: { id: "c" } }),
}));
vi.mock("@/features/dm/hooks/useSrdMonsters", () => ({
  useSrdMonsters: () => ({ monsters: [] }),
}));
vi.mock("../hooks/useMonsterLibrary", () => ({ useMonsterLibrary: () => lib }));

const ogre: CustomMonster = {
  id: "m1",
  name: "Swamp Ogre",
  size: "Large",
  hp: 59,
  ac: 11,
  default_initiative: -1,
  str_score: 19,
  damage_resistances: ["poison"],
  description: "Smells of peat.",
  portrait_url: null,
};
const imp: CustomMonster = {
  id: "m2",
  name: "Imp",
  hp: 10,
  ac: 13,
  default_initiative: 3,
};

function setup() {
  const onSelect = vi.fn();
  render(
    <MonsterPicker
      customMonsters={[ogre, imp]}
      onSelect={onSelect}
      onLibraryChange={vi.fn()}
    />,
  );
  return { onSelect };
}

describe("MonsterPicker (#61)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("R1: adding a library monster hands over its whole stat block", async () => {
    const { onSelect } = setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Add Swamp Ogre to the encounter" }),
    );
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Swamp Ogre",
        size: "Large",
        hp: 59,
        ac: 11,
        initiative: -1,
        str_score: 19,
        damage_resistances: ["poison"],
        description: "Smells of peat.",
        portrait_url: undefined,
      }),
    );
  });

  it("R1: the filter narrows the library, and a monster can be removed", async () => {
    setup();
    await userEvent.type(screen.getByPlaceholderText("Filter monsters…"), "imp");
    expect(screen.queryByText("Swamp Ogre")).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Remove Imp from the library" }),
    );
    expect(lib.remove).toHaveBeenCalledWith("m2");
  });

  it("R1: a custom monster saves to the library and the form closes", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Custom" }));
    await userEvent.type(screen.getByPlaceholderText("Monster name"), "Bog Wisp");
    await userEvent.click(screen.getByRole("button", { name: "Save to Library" }));
    expect(lib.addCustom).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Bog Wisp",
        hp: 10,
        ac: 12,
        default_initiative: 0,
      }),
    );
    await vi.waitFor(() => {
      expect(screen.queryByPlaceholderText("Monster name")).toBeNull();
    });
  });
});
