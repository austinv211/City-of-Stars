import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WaitingRolls, type WaitingRoll } from "./WaitingRolls";

const popup = vi.hoisted(() => ({ open: vi.fn() }));
vi.mock("@/core/lib/rollPopup", () => ({ openRollRequest: popup.open }));

const rolls: WaitingRoll[] = [
  {
    targetId: "t1",
    characterId: "c1",
    characterName: "Isolde",
    label: "Wisdom saving throw",
  },
  {
    targetId: "t2",
    characterId: "c2",
    characterName: "Bram",
    label: "Perception check",
  },
];

describe("WaitingRolls", () => {
  it("R21, decision 0091: each roll the DM asked for opens the roll pop-up", async () => {
    const onPick = vi.fn();
    render(<WaitingRolls rolls={rolls} onPick={onPick} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Bram: Perception check" }),
    );
    expect(popup.open).toHaveBeenCalledWith("t2");
    expect(onPick).toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Isolde: Wisdom saving throw" }),
    ).toBeInTheDocument();
  });
});
