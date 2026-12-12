import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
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

function renderPanel(attacks: CharacterAttack[], spells: CharacterSpell[]) {
  render(
    <TooltipProvider>
      <AttacksPanel
        characterId="c"
        attacks={attacks}
        spells={spells}
        isOwn={false}
        onRefresh={vi.fn()}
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
});
