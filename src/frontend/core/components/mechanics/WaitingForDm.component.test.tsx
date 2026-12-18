import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WaitingForDm } from "./WaitingForDm";

/** Plan withdraw-ability-request R3 (#60); decision 0097. */
describe("WaitingForDm (R3)", () => {
  it("R3: says what's waiting and withdraws it", async () => {
    const onWithdraw = vi.fn(() => Promise.resolve());
    render(<WaitingForDm label="Feed">Feeding: waiting for the DM.</WaitingForDm>);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Feeding: waiting for the DM.",
    );
    expect(screen.queryByRole("button")).toBeNull();
    render(
      <WaitingForDm label="Feed" onWithdraw={onWithdraw}>
        Feeding: waiting for the DM.
      </WaitingForDm>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Withdraw the Feed request" }),
    );
    expect(onWithdraw).toHaveBeenCalledOnce();
  });

  it("R3: a withdraw that fails says so", async () => {
    render(
      <WaitingForDm
        label="Feed"
        onWithdraw={() => Promise.reject(new Error("Someone answered this already."))}
      >
        Feeding: waiting for the DM.
      </WaitingForDm>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Withdraw the Feed request" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Someone answered this already.",
    );
  });
});
