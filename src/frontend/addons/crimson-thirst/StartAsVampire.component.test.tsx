import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StartAsVampire } from "./StartAsVampire";

const sdk = vi.hoisted(() => ({ allowed: true }));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useAddOnSettings: () => ({ players_may_join: sdk.allowed }),
}));

/** Plan crimson-thirst-addon R1; decisions 0033, 0079. */
describe("StartAsVampire", () => {
  it("R1: when the DM allows it, the creator offers starting as a vampire", async () => {
    sdk.allowed = true;
    const setChoice = vi.fn();
    render(<StartAsVampire campaignId="c" characterName="Ada" choice={undefined} setChoice={setChoice} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Start Ada as a vampire" }));
    expect(setChoice).toHaveBeenCalledWith(true);
  });

  it("R1: otherwise it isn't offered", () => {
    sdk.allowed = false;
    const { container } = render(
      <StartAsVampire campaignId="c" characterName="Ada" choice={undefined} setChoice={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
