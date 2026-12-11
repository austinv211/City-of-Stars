import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { indexContent } from "@/lib/ruleset/engine";
import { SpellSearch } from "./SpellSearch";

const spells = indexContent(loadRulesetFromDisk("dnd-2024").content).all("spell");

describe("SpellSearch", () => {
  it("R5: offers our 2024 spells and fills the draft from the one picked", async () => {
    const onPick = vi.fn();
    render(<SpellSearch spells={spells} onPick={onPick} />);
    await userEvent.type(screen.getByRole("textbox", { name: "Search spells" }), "fireb");
    await userEvent.click(screen.getByRole("button", { name: /Fireball.*Level 3/ }));
    expect(onPick).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Fireball",
        level: 3,
        school: "Evocation",
        casting_time: "Action",
        components: "V, S, M",
        damage_dice: "8d6",
        attack_type: "dexterity save",
      }),
    );
  });

  it("R5: a cantrip reads as one", async () => {
    render(<SpellSearch spells={spells} onPick={vi.fn()} />);
    await userEvent.type(screen.getByRole("textbox", { name: "Search spells" }), "fire bolt");
    expect(screen.getByRole("button", { name: /Fire Bolt.*Cantrip/ })).toBeInTheDocument();
  });
});
