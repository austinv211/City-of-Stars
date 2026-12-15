import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { combatant } from "../../lib/participantFixture";
import type { EncounterParticipant } from "../../types/encounter.types";
import { EconomyBar } from "./EconomyBar";
import type { CombatRolls } from "./useCombatRolls";

function setup(over: Partial<EncounterParticipant> = {}) {
  const rolls = { spendAction: vi.fn() } as unknown as CombatRolls;
  const onUse = vi.fn();
  render(
    <EconomyBar
      participant={combatant("p", 0, { is_player: true, ...over })}
      characterClass="Fighter"
      rolls={rolls}
      locked={false}
      onSetTurnFlag={vi.fn()}
      campaignAbilities={{ bonus: [{ id: "ability:jump", label: "Jump-Cut", onUse }] }}
    />,
  );
  return { rolls, onUse };
}

describe("EconomyBar campaign abilities", () => {
  it("R8: a campaign ability shows under its slot and using it spends the slot", async () => {
    const { rolls, onUse } = setup();
    await userEvent.click(screen.getByRole("button", { name: "Jump-Cut" }));
    expect(onUse).toHaveBeenCalled();
    expect(rolls.spendAction).toHaveBeenCalledWith(
      "Jump-Cut",
      "bonus",
      "ability:jump",
      expect.objectContaining({ name: "Jump-Cut" }),
    );
  });

  it("R8: once the slot is spent, the ability waits for the next turn", () => {
    setup({ bonus_used: true });
    expect(screen.getByRole("button", { name: "Jump-Cut" })).toBeDisabled();
  });
});
