import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { StageState } from "../../lib/encounterStage";
import { TurnBar } from "./TurnBar";

const base: StageState = {
  phase: "watching",
  round: 1,
  active: null,
  next: null,
  own: null,
  economy: null,
  effectsOnMe: [],
  blocked: [],
  started: false,
};

/** Plan addon-encounter-polish R3 (#58); decision 0096. */
describe("TurnBar (R3)", () => {
  it("R3: says Not started only before the first turn", () => {
    render(<TurnBar stage={base} />);
    expect(screen.getByText("Not started")).toBeInTheDocument();
  });

  it("R3: a started encounter whose combatants are loading doesn't claim Not started", () => {
    render(<TurnBar stage={{ ...base, started: true }} />);
    expect(screen.queryByText("Not started")).toBeNull();
  });
});
