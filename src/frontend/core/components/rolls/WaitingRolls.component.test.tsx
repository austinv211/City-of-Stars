import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { RollBanner, WaitingRolls, type WaitingRoll } from "./WaitingRolls";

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
  it("R21: each roll the DM asked for links to that character's sheet", () => {
    render(<WaitingRolls rolls={rolls} />, { wrapper: MemoryRouter });
    expect(
      screen.getByRole("link", { name: "Isolde: Wisdom saving throw" }),
    ).toHaveAttribute("href", "/characters/c1");
    expect(
      screen.getByRole("link", { name: "Bram: Perception check" }),
    ).toHaveAttribute("href", "/characters/c2");
  });
});

describe("RollBanner", () => {
  it("R21: on any other page, the first waiting roll and how many more", () => {
    render(<RollBanner rolls={rolls} />, { wrapper: MemoryRouter });
    expect(
      screen.getByText("The DM asks Isolde for a Wisdom saving throw (and 1 more)."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Answer" })).toHaveAttribute(
      "href",
      "/characters/c1",
    );
  });

  it("R21: nothing waiting, no banner", () => {
    render(<RollBanner rolls={[]} />, { wrapper: MemoryRouter });
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("R21: Later puts it aside until another roll is asked for", async () => {
    const { rerender } = render(<RollBanner rolls={rolls} />, { wrapper: MemoryRouter });
    await userEvent.click(screen.getByRole("button", { name: "Later" }));
    expect(screen.queryByRole("link", { name: "Answer" })).not.toBeInTheDocument();
    rerender(<RollBanner rolls={[...rolls, { ...rolls[0], targetId: "t3" }]} />);
    expect(screen.getByRole("link", { name: "Answer" })).toBeInTheDocument();
  });
});
