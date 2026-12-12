import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TooltipProvider } from "@/core/components/ui/tooltip";
import { AttacksPanel } from "./AttacksPanel";
import type { CharacterAttack, CharacterSpell } from "../types/character.types";

/** Decision 0005 (R5): damage cantrips come from the Spells list. */

const spell = (name: string, over: Partial<CharacterSpell> = {}): CharacterSpell => ({
  id: name,
  character_id: "c",
  name,
  level: 0,
  school: "Evocation",
  is_prepared: true,
  is_ritual: false,
  concentration: false,
  casting_time: "Action",
  range_text: "120 feet",
  components: ["V", "S"],
  description: null,
  damage_type: null,
  attack_type: null,
  damage_dice: null,
  ...over,
});

const storedFireBolt = {
  id: "a1",
  character_id: "c",
  name: "Fire Bolt",
  attack_modifier: 9,
  dice_count: 1,
  dice_sides: 10,
  damage_modifier: 0,
  damage_type: "fire",
  is_ranged: true,
  is_spell: true,
  is_finesse: false,
  is_thrown: false,
  is_light: false,
  mastery: null,
  versatile_sides: null,
  notes: null,
} as unknown as CharacterAttack;

const carriedTrident = {
  ...storedFireBolt,
  id: "weapon:trident",
  name: "Trident",
  attack_modifier: 5,
  dice_sides: 8,
  damage_modifier: 3,
  damage_type: "piercing",
  is_ranged: false,
  is_spell: false,
  is_thrown: true,
  mastery: "Topple",
  versatile_sides: 10,
  derived: true,
} as CharacterAttack;

const catalog = [
  {
    kind: "weapon" as const,
    key: "trident",
    name: "Trident",
    summary: "1d8 piercing",
    weight: 4,
    cost: "5 GP",
  },
  {
    kind: "gear" as const,
    key: "rope",
    name: "Rope",
    summary: "Rope",
    weight: 5,
    cost: "1 GP",
  },
];

function renderPanel(
  attacks: CharacterAttack[],
  spells: CharacterSpell[],
  over: Partial<Parameters<typeof AttacksPanel>[0]> = {},
) {
  render(
    <TooltipProvider>
      <AttacksPanel
        characterId="c"
        attacks={attacks}
        spells={spells}
        isOwn={false}
        onRefresh={vi.fn()}
        catalog={catalog}
        onAddWeapon={vi.fn()}
        {...over}
      />
    </TooltipProvider>,
  );
}

describe("AttacksPanel", () => {
  it("R5: a damage cantrip in Spells appears in Attacks; a utility one doesn't", () => {
    renderPanel(
      [],
      [
        spell("Fire Bolt", {
          damage_dice: "1d10",
          damage_type: "fire",
          attack_type: "ranged",
        }),
        spell("Light"),
      ],
    );
    expect(screen.getByText("Fire Bolt")).toBeInTheDocument();
    expect(screen.getByText("Cantrip")).toBeInTheDocument();
    expect(screen.queryByText("Light")).not.toBeInTheDocument();
  });

  it("R5: an old stored row for a known cantrip gives way to the derived one", () => {
    renderPanel(
      [storedFireBolt],
      [
        spell("Fire Bolt", {
          damage_dice: "1d10",
          damage_type: "fire",
          attack_type: "ranged",
        }),
      ],
    );
    expect(screen.getAllByText("Fire Bolt")).toHaveLength(1);
    expect(screen.queryByText(/Hit: \+9/)).not.toBeInTheDocument();
  });

  it("R2: a carried weapon shows its worked-out attack and can't be deleted here", () => {
    renderPanel([carriedTrident], [], { isOwn: true });
    const row = screen.getByText("Trident").closest<HTMLElement>("[data-attack]");
    if (!row) throw new Error("no attack row");
    expect(within(row).getByText(/Hit: \+5 · 1d8\+3 piercing/)).toBeInTheDocument();
    expect(within(row).getByText("Carried")).toBeInTheDocument();
    expect(within(row).getByText("Versatile d10")).toBeInTheDocument();
    expect(
      within(row).queryByRole("button", { name: /Delete/ }),
    ).not.toBeInTheDocument();
  });

  it("R3: adding a weapon searches the 2024 weapons and puts it in the inventory", async () => {
    const onAddWeapon = vi.fn();
    renderPanel([], [], { isOwn: true, onAddWeapon });
    await userEvent.click(screen.getByRole("button", { name: /Add/ }));
    await userEvent.type(screen.getByRole("textbox", { name: "Search weapons" }), "tr");
    expect(screen.queryByText("Rope")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Trident/ }));
    expect(onAddWeapon).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Trident" }),
    );
  });
});
