import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CURRENCY_PRESETS, DND_COINS } from "@/core/lib/currency";
import { ChangeCurrencyDialog, type NamedWallet } from "./ChangeCurrencyDialog";

/** R19, decision 0040: changing money shows every wallet before and after. */

const wallets: NamedWallet[] = [
  { name: "Isolde", money: { gp: 142, cp: 7 } },
  { name: "Theo", money: {} },
];

function setup(onConfirm = vi.fn().mockResolvedValue(undefined)) {
  render(
    <ChangeCurrencyDialog
      open
      onOpenChange={vi.fn()}
      from={DND_COINS}
      wallets={wallets}
      onConfirm={onConfirm}
    />,
  );
  return { onConfirm, user: userEvent.setup() };
}

const row = (name: string) =>
  within(screen.getByRole("row", { name: new RegExp(name) }));

describe("ChangeCurrencyDialog", () => {
  it("R19: picking new money shows each wallet now and after", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("radio", { name: /Dollars/ }));
    expect(row("Isolde").getByText("142 GP · 7 CP")).toBeInTheDocument();
    expect(row("Isolde").getByText("$14,207")).toBeInTheDocument();
    expect(row("Theo").getByText("$0")).toBeInTheDocument();
  });

  it("R19: says when converting loses small change", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("radio", { name: /Credits/ }));
    expect(screen.getByText(/round down/)).toBeInTheDocument();
  });

  it("R19: the same money can't be picked again", () => {
    setup();
    expect(screen.getByRole("button", { name: /Change and convert/ })).toBeDisabled();
  });

  it("R19: confirming sends the new currency once", async () => {
    const { onConfirm, user } = setup();
    await user.click(screen.getByRole("radio", { name: /Dollars/ }));
    await user.click(
      screen.getByRole("button", { name: "Change and convert 2 wallets" }),
    );
    expect(onConfirm).toHaveBeenCalledWith(CURRENCY_PRESETS.dollars);
  });
});
