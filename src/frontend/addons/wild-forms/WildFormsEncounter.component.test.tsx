import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WildFormsEncounter } from "./WildFormsEncounter";

const sdk = vi.hoisted(() => ({ isDM: true }));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useIsDM: () => sdk.isDM,
  useCampaignCharacters: () => [{ id: "isolde", name: "Isolde", level: 3 }],
  useBeasts: () => [],
  useAddOnMechanics: () => ({ loading: false, ability: () => ({ id: "poly" }) }),
}));

/** Plan polymorph-dm-cast R5; decision 0092. */
describe("WildFormsEncounter (R5)", () => {
  it("R5: the DM can polymorph a character from their quick view", () => {
    sdk.isDM = true;
    render(<WildFormsEncounter campaignId="c" characterId="isolde" canEdit />);
    expect(
      screen.getByRole("button", { name: "An enemy casts Polymorph" }),
    ).toBeInTheDocument();
  });

  it("R5: a player sees nothing there", () => {
    sdk.isDM = false;
    const { container } = render(
      <WildFormsEncounter campaignId="c" characterId="isolde" canEdit />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
