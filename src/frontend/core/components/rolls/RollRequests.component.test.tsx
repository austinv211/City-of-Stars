import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { OpenRollRequest } from "@/core/hooks/useRollRequests";
import { RequestRollDialog } from "./RequestRollDialog";
import { RollResults } from "./RollResults";

const characters = [
  { id: "c1", name: "Isolde" },
  { id: "c2", name: "Bram" },
];

describe("RequestRollDialog", () => {
  it("R20: asks everyone for a saving throw with a hidden DC by default", async () => {
    const onSubmit = vi.fn(() => Promise.resolve());
    render(
      <RequestRollDialog
        open
        onOpenChange={vi.fn()}
        characters={characters}
        onSubmit={onSubmit}
      />,
    );
    await userEvent.click(screen.getByRole("radio", { name: "Saving throw" }));
    await userEvent.selectOptions(screen.getByLabelText("Ability"), "wisdom");
    await userEvent.type(screen.getByLabelText("DC (optional)"), "15");
    expect(screen.getByRole("switch", { name: "Show DC to players" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    await userEvent.type(
      screen.getByLabelText("Message (optional)"),
      "The whispers grow louder.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Ask for the roll" }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        characterIds: ["c1", "c2"],
        kind: "save",
        ability: "wisdom",
        dc: 15,
        showDc: false,
        advantage: "normal",
        message: "The whispers grow louder.",
      }),
    );
  });

  it("R20: one character, a skill, with advantage", async () => {
    const onSubmit = vi.fn(() => Promise.resolve());
    render(
      <RequestRollDialog
        open
        onOpenChange={vi.fn()}
        characters={characters}
        onSubmit={onSubmit}
      />,
    );
    await userEvent.click(screen.getByRole("radio", { name: "Chosen characters" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Bram" }));
    await userEvent.click(screen.getByRole("radio", { name: "Skill" }));
    await userEvent.selectOptions(screen.getByLabelText("Skill"), "Perception");
    await userEvent.click(screen.getByRole("radio", { name: "Advantage" }));
    await userEvent.click(screen.getByRole("button", { name: "Ask for the roll" }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        characterIds: ["c2"],
        kind: "skill",
        skill: "Perception",
        advantage: "advantage",
      }),
    );
  });

  it("R20: custom dice are checked as typed, and nobody chosen can't be sent", async () => {
    render(
      <RequestRollDialog
        open
        onOpenChange={vi.fn()}
        characters={characters}
        onSubmit={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByRole("radio", { name: "Dice" }));
    await userEvent.type(screen.getByLabelText("Dice"), "2d6+1");
    expect(screen.getByText("Rolls 3–13")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "Chosen characters" }));
    expect(screen.getByText("Choose at least one character.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ask for the roll" })).toBeDisabled();
  });
});

const request = (over: Partial<OpenRollRequest> = {}): OpenRollRequest =>
  ({
    id: "r1",
    kind: "save",
    ability: "wisdom",
    skill: null,
    dice: null,
    dc: 15,
    show_dc: false,
    advantage: "normal",
    message: "",
    status: "open",
    targets: [
      { id: "t1", character_id: "c1", status: "answered", total: 17, method: "app" },
      { id: "t2", character_id: "c2", status: "answered", total: 9, method: "table" },
      { id: "t3", character_id: "c3", status: "waiting", total: null, method: null },
    ],
    ...over,
  }) as OpenRollRequest;

describe("RollResults", () => {
  const names = { c1: "Isolde", c2: "Bram", c3: "Wren" };

  it("R23: each answer with how it was rolled and pass or fail, and who is still to answer", () => {
    render(<RollResults requests={[request()]} names={names} onClose={vi.fn()} />);
    const list = screen.getByRole("list", { name: "Wisdom saving throw, DC 15" });
    expect(within(list).getByText("Isolde")).toBeInTheDocument();
    expect(within(list).getByText("17 · in app · Pass")).toBeInTheDocument();
    expect(within(list).getByText("9 · table dice · Fail")).toBeInTheDocument();
    expect(within(list).getByText("Waiting")).toBeInTheDocument();
  });

  it("R23: the DM closes or cancels", async () => {
    const onClose = vi.fn();
    render(<RollResults requests={[request()]} names={names} onClose={onClose} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Cancel Wisdom saving throw" }),
    );
    expect(onClose).toHaveBeenCalledWith("r1", true);
    await userEvent.click(
      screen.getByRole("button", { name: "Close Wisdom saving throw" }),
    );
    expect(onClose).toHaveBeenCalledWith("r1", false);
  });
});
