import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CURRENCY_PRESETS, DND_COINS } from "@/core/lib/currency";
import { NewCampaignDialog } from "./NewCampaignDialog";

/** R17, decision 0040: guided setup, Basics then Money, saved together. */

function setup(onCreate = vi.fn().mockResolvedValue(undefined)) {
  render(<NewCampaignDialog open onOpenChange={vi.fn()} onCreate={onCreate} />);
  return { onCreate, user: userEvent.setup() };
}

describe("NewCampaignDialog", () => {
  it("R17: Enter on the name moves to Money and creates nothing", async () => {
    const { onCreate, user } = setup();
    await user.type(screen.getByLabelText("Name"), "City of Stars{Enter}");
    expect(screen.getByRole("radiogroup", { name: "Money" })).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
  });

  it("R17: moving on without a name says so in plain words", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Next: Money" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Give the campaign a name.");
    expect(screen.queryByRole("radiogroup", { name: "Money" })).not.toBeInTheDocument();
  });

  it("R17: D&D coins is picked to start, and the example follows the pick", async () => {
    const { user } = setup();
    await user.type(screen.getByLabelText("Name"), "Neon Precinct{Enter}");
    expect(screen.getByRole("radio", { name: /D&D coins/ })).toBeChecked();
    expect(screen.getByText("15 GP")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /Dollars/ }));
    expect(screen.getByText("$1,500")).toBeInTheDocument();
    expect(screen.getByText("$15,500")).toBeInTheDocument();
  });

  it("R17: a custom currency that can't be used blocks Create and says why", async () => {
    const { onCreate, user } = setup();
    await user.type(screen.getByLabelText("Name"), "Crown Lands{Enter}");
    await user.click(screen.getByRole("radio", { name: /Your own/ }));
    await user.clear(screen.getByLabelText("1 GP is worth"));
    await user.type(screen.getByLabelText("1 GP is worth"), "1.5");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Type a whole number, like 10.",
    );
    expect(screen.getByRole("button", { name: "Create campaign" })).toBeDisabled();
    expect(onCreate).not.toHaveBeenCalled();
  });

  it("R17: Create sends the name, icon, description and currency together", async () => {
    const { onCreate, user } = setup();
    await user.type(screen.getByLabelText("Name"), "  Neon Precinct  {Enter}");
    await user.click(screen.getByRole("radio", { name: /Dollars/ }));
    await user.click(screen.getByRole("button", { name: "Create campaign" }));
    expect(onCreate).toHaveBeenCalledWith({
      name: "Neon Precinct",
      icon: null,
      description: null,
      currency: CURRENCY_PRESETS.dollars,
    });
  });

  it("R17: Back keeps what was typed", async () => {
    const { onCreate, user } = setup();
    await user.type(screen.getByLabelText("Name"), "Sword Coast{Enter}");
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByLabelText("Name")).toHaveValue("Sword Coast");
    await user.click(screen.getByLabelText("Name"));
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("button", { name: "Create campaign" }));
    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Sword Coast", currency: DND_COINS }),
    );
  });

  it("R17: a failed create keeps the dialog and says so plainly", async () => {
    const { user } = setup(vi.fn().mockRejectedValue(new Error("violates check")));
    await user.type(screen.getByLabelText("Name"), "Sword Coast{Enter}");
    await user.click(screen.getByRole("button", { name: "Create campaign" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The campaign couldn't be created. Try again.",
    );
    expect(screen.getByRole("button", { name: "Create campaign" })).toBeEnabled();
  });
});
