import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RollPrompt, type RollPromptProps } from "./RollPrompt";

function setup(over: Partial<RollPromptProps> = {}) {
  const props: RollPromptProps = {
    label: "Wisdom saving throw",
    message: "The whispers grow louder.",
    dc: null,
    advantage: "normal",
    plan: { count: 1, sides: 20, modifier: 3 },
    answer: null,
    onRoll: vi.fn(() => Promise.resolve()),
    onTable: vi.fn(() => Promise.resolve()),
    ...over,
  };
  render(<RollPrompt {...props} />);
  return props;
}

describe("RollPrompt", () => {
  it("R21: says what the DM asks for, with their message", () => {
    setup({ dc: 15, advantage: "advantage" });
    expect(
      screen.getByRole("heading", { name: "The DM asks for a Wisdom saving throw" }),
    ).toBeInTheDocument();
    expect(screen.getByText("“The whispers grow louder.”")).toBeInTheDocument();
    expect(screen.getByText("DC 15")).toBeInTheDocument();
    expect(screen.getByText("With advantage")).toBeInTheDocument();
  });

  it("R22: one tap rolls with the sheet's modifier", async () => {
    const p = setup();
    await userEvent.click(screen.getByRole("button", { name: "Roll +3" }));
    expect(p.onRoll).toHaveBeenCalled();
  });

  it("R22: table dice take the face and show the total before sending", async () => {
    const p = setup();
    await userEvent.click(screen.getByRole("button", { name: "Table dice" }));
    const face = screen.getByLabelText("What the d20 shows");
    await userEvent.type(face, "21");
    expect(screen.getByText("A d20 shows 1 to 20.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    await userEvent.clear(face);
    await userEvent.type(face, "12");
    expect(screen.getByText("12 + 3 = 15")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(p.onTable).toHaveBeenCalledWith(12);
  });

  it("R23: after answering, the total, with pass or fail only when the DC is shown", () => {
    setup({ answer: { total: 15, method: "app" }, dc: 15 });
    expect(screen.getByText("You rolled 15 · Pass")).toBeInTheDocument();
  });

  it("R23: with a hidden DC, just the total", () => {
    setup({ answer: { total: 9, method: "table" } });
    expect(
      screen.getByText("You rolled 9 with table dice. The DM has it."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Pass|Fail/)).not.toBeInTheDocument();
  });
});
