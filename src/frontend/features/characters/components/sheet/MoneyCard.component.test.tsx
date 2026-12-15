import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CURRENCY_PRESETS, DND_COINS } from "@/core/lib/currency";
import { MoneyCard } from "./MoneyCard";

/** R14, decision 0039: Spend/Add toggle, a preview, then one tap to apply. */

const coins = { pp: 1, gp: 23, sp: 4, cp: 12 };

function setup(props: Partial<Parameters<typeof MoneyCard>[0]> = {}) {
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(
    <MoneyCard
      wallet={coins}
      currency={DND_COINS}
      canEdit
      onSave={onSave}
      {...props}
    />,
  );
  return { onSave, user: userEvent.setup() };
}

describe("MoneyCard", () => {
  it("R14: shows each coin the character holds", () => {
    setup();
    expect(screen.getByText("Worth 33.52 GP in all")).toBeInTheDocument();
    expect(screen.getByLabelText("23 GP")).toBeInTheDocument();
  });

  it("R14: spending previews the coins left, then saves against what was shown", async () => {
    const { onSave, user } = setup();
    await user.type(screen.getByLabelText("Amount"), "15");
    expect(screen.getByTestId("money-after")).toHaveTextContent(
      "1 PP · 8 GP · 4 SP · 12 CP",
    );
    await user.click(screen.getByRole("button", { name: "Spend 15 GP" }));
    expect(onSave).toHaveBeenCalledWith(coins, { pp: 1, gp: 8, sp: 4, cp: 12 });
  });

  it("R14: spending more than the character has is blocked", async () => {
    const { onSave, user } = setup();
    await user.type(screen.getByLabelText("Amount"), "5000");
    expect(screen.getByTestId("money-after")).toHaveTextContent("Not enough money");
    const spend = screen.getByRole("button", { name: "Spend 5000 GP" });
    expect(spend).toHaveAttribute("aria-disabled", "true");
    await user.click(spend);
    expect(onSave).not.toHaveBeenCalled();
  });

  it("decision 0045: a blocked button says why when pressed or hovered", async () => {
    const { user } = setup();
    // The first "Spend" is the Spend/Add toggle; the second applies.
    const empty = screen.getAllByRole("button", { name: "Spend" })[1];
    expect(empty).toHaveAttribute("title", "Type an amount first.");
    await user.click(empty);
    expect(screen.getByRole("alert")).toHaveTextContent("Type an amount first.");
    await user.type(screen.getByLabelText("Amount"), "5000");
    await user.click(screen.getByRole("button", { name: "Spend 5000 GP" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Not enough money: this character has 1 PP · 23 GP · 4 SP · 12 CP.",
    );
  });

  it("R14: adding puts the coins in the picked denomination", async () => {
    const { onSave, user } = setup();
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: "SP" }));
    await user.type(screen.getByLabelText("Amount"), "6");
    await user.click(screen.getByRole("button", { name: "Add 6 SP" }));
    expect(onSave).toHaveBeenCalledWith(coins, { pp: 1, gp: 23, sp: 10, cp: 12 });
  });

  it("R14: a decimal currency shows one balance and takes cents", async () => {
    const { onSave, user } = setup({
      wallet: { cent: 1_427_450 },
      currency: CURRENCY_PRESETS.dollars,
    });
    expect(screen.getByLabelText("Balance")).toHaveTextContent("$14,274.50");
    expect(screen.queryByRole("button", { name: "¢" })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Amount"), "1500.25");
    expect(screen.getByTestId("money-after")).toHaveTextContent("$12,774.25");
    await user.click(screen.getByRole("button", { name: "Spend $1,500.25" }));
    expect(onSave).toHaveBeenCalledWith({ cent: 1_427_450 }, { cent: 1_277_425 });
  });

  it("R14: an amount that isn't money says so in plain words", async () => {
    const { user } = setup({ wallet: {}, currency: CURRENCY_PRESETS.dollars });
    await user.type(screen.getByLabelText("Amount"), "1.005");
    expect(screen.getByTestId("money-after")).toHaveTextContent(
      "Type an amount like 12.50",
    );
  });

  it("R14: someone who can't edit sees the money but no controls", () => {
    setup({ canEdit: false });
    expect(screen.getByLabelText("23 GP")).toBeInTheDocument();
    expect(screen.queryByLabelText("Amount")).not.toBeInTheDocument();
  });

  it("R14: when the money changed meanwhile, the card says so and keeps the amount", async () => {
    const conflict = Object.assign(new Error("money changed meanwhile"), {
      code: "40001",
    });
    const { onSave, user } = setup();
    onSave.mockRejectedValueOnce(conflict);
    await user.type(screen.getByLabelText("Amount"), "1");
    await user.click(screen.getByRole("button", { name: "Spend 1 GP" }));
    expect(
      await screen.findByText(
        "Someone changed this money just now. Check it and try again.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Amount")).toHaveValue("1");
  });
});
