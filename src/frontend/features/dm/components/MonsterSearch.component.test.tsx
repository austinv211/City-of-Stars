import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { indexContent } from "@/lib/ruleset/engine";
import { MonsterSearch } from "./MonsterSearch";

const monsters = indexContent(loadRulesetFromDisk("dnd-2024").content).all("monster");

describe("MonsterSearch", () => {
  it("R9: finds 2024 monsters with their type and CR, and hands back the one picked", async () => {
    const onPick = vi.fn();
    render(<MonsterSearch monsters={monsters} onPick={onPick} />);
    await userEvent.type(
      screen.getByRole("textbox", { name: "Search 2024 monsters" }),
      "goblin",
    );
    expect(screen.getByText(/Goblin Boss/)).toBeInTheDocument();
    expect(screen.getAllByText(/Fey \(Goblinoid\).*CR 1\/4/).length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole("button", { name: /^Goblin Warrior/ }));
    expect(onPick).toHaveBeenCalledWith(
      expect.objectContaining({ key: "goblin-warrior" }),
    );
  });

  it("R9: says so while the bestiary loads", () => {
    render(<MonsterSearch monsters={null} onPick={vi.fn()} />);
    expect(screen.getByText(/Loading monsters/)).toBeInTheDocument();
  });
});
