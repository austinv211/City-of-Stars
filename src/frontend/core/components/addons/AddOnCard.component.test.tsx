import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AddOnListing } from "@/core/addons/contract";
import { AddOnCard } from "./AddOnCard";

const listing = (over: Partial<AddOnListing> = {}): AddOnListing => ({
  id: "x",
  name: "Crimson Thirst",
  tagline: "Hunger, frenzy and the price of blood.",
  description: "",
  adds: ["Hunger meter", "Feeding"],
  Art: () => <div />,
  status: "available",
  ...over,
});

describe("AddOnCard (R3, R4)", () => {
  it("R3: a coming-soon card says so and has no switch", () => {
    render(
      <AddOnCard
        listing={listing({ status: "coming-soon" })}
        on={false}
        onOpen={vi.fn()}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    expect(screen.getByText("Hunger meter")).toBeInTheDocument();
  });

  it("R4: the DM's switch shows the state and flips it", async () => {
    const onToggle = vi.fn();
    render(
      <AddOnCard listing={listing()} on={false} onOpen={vi.fn()} onToggle={onToggle} />,
    );
    const sw = screen.getByRole("switch", { name: "Crimson Thirst" });
    expect(sw).toHaveAttribute("aria-checked", "false");
    await userEvent.click(sw);
    expect(onToggle).toHaveBeenCalled();
  });

  it("R6: read-only cards (players) show On without a switch", () => {
    render(<AddOnCard listing={listing()} on onOpen={vi.fn()} />);
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    expect(screen.getByText("On")).toBeInTheDocument();
  });

  it("R3: Details opens the card", async () => {
    const onOpen = vi.fn();
    render(<AddOnCard listing={listing()} on={false} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(onOpen).toHaveBeenCalled();
  });
});
