import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { SpellsPanel } from "./SpellsPanel";
import type { CharacterSpell } from "../types/character.types";

/** Decision 0010 (R4): the sheet shows what's prepared and counts it by the rules. */

const spell = (name: string, is_prepared: boolean): CharacterSpell => ({
  id: name,
  character_id: "c",
  name,
  level: 1,
  school: "Evocation",
  is_prepared,
  is_ritual: false,
  concentration: false,
  casting_time: "Action",
  range_text: "120 feet",
  components: ["V", "S"],
  description: null,
  damage_type: null,
  attack_type: null,
  damage_dice: null,
});

// A new Sage Wizard: four prepared from the spellbook, two not, and Magic
// Initiate's spell, which a feat keeps prepared.
const spells = [
  spell("Shield", true),
  spell("Sleep", true),
  spell("Alarm", true),
  spell("Burning Hands", true),
  spell("Charm Person", false),
  spell("Color Spray", false),
  spell("Magic Missile", true),
];

function renderPanel(isOwn: boolean) {
  render(
    <SpellsPanel
      characterId="c"
      characterClass="Wizard"
      level={1}
      spellcastingAbility="intelligence"
      spellAttackMod={5}
      spellSaveDc={13}
      spells={spells}
      slots={[]}
      expend={vi.fn()}
      recover={vi.fn()}
      isOwn={isOwn}
      onRefresh={vi.fn()}
      preparedOutsideLimit={new Set(["magic missile"])}
      ruleSpells={[]}
    />,
  );
}

describe("SpellsPanel", () => {
  it("R4: a feat's always-prepared spell doesn't push a new Wizard over the limit", () => {
    renderPanel(false);
    expect(screen.getByText(/Prepared 4\/4/)).toBeInTheDocument();
    expect(screen.queryByText(/over limit/)).not.toBeInTheDocument();
    expect(screen.getByText("Always prepared")).toBeInTheDocument();
  });

  it("R4: which spells are prepared shows without entering edit mode", () => {
    renderPanel(false);
    // Four picks plus Magic Initiate's; the rest of the book isn't.
    expect(screen.getAllByText("Prepared", { selector: ".sr-only" })).toHaveLength(4);
    expect(screen.getAllByText("Not prepared", { selector: ".sr-only" })).toHaveLength(
      2,
    );
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("R4: in edit mode, each spell the player prepares is a toggle; the feat's isn't", () => {
    renderPanel(true);
    expect(screen.getAllByRole("switch")).toHaveLength(6);
    expect(
      screen.getByRole("switch", { name: "Prepared: Charm Person" }),
    ).not.toBeChecked();
    expect(
      screen.queryByRole("switch", { name: "Prepared: Magic Missile" }),
    ).toBeNull();
  });
});
