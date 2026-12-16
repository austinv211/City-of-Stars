import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { CONTRACT_VERSION, type AddOn, type SlotProps } from "./contract";
import { PortraitSlotView } from "./PortraitSlot";

const addon = (id: string, portrait?: AddOn["slots"]): AddOn => ({
  id,
  version: 1,
  contractVersion: CONTRACT_VERSION,
  mechanics: {},
  slots: portrait,
});

const props: Omit<SlotProps["portrait"], "children"> = {
  campaignId: "c",
  characterId: "x",
  size: "card",
  round: true,
  transformation: { kind: "wild_shape", form: "wolf" },
};

/** Plan wild-forms-addon R2, decision 0058: add-ons may wrap a portrait. */
describe("PortraitSlot (R2)", () => {
  it("R2: with no add-on filling it, the app's portrait shows as it is", () => {
    render(
      <PortraitSlotView modules={[addon("a")]} props={props}>
        <img alt="Isolde" />
      </PortraitSlotView>,
    );
    expect(screen.getByRole("img", { name: "Isolde" })).toBeInTheDocument();
  });

  it("R2: an add-on draws around the portrait and sees the character's form", () => {
    const Frame = ({ children, transformation }: SlotProps["portrait"]) => (
      <div data-testid="frame">
        {transformation?.form}
        {children}
      </div>
    );
    render(
      <PortraitSlotView modules={[addon("a", { portrait: Frame })]} props={props}>
        <img alt="Isolde" />
      </PortraitSlotView>,
    );
    expect(screen.getByTestId("frame")).toHaveTextContent("wolf");
    expect(screen.getByTestId("frame")).toContainElement(
      screen.getByRole("img", { name: "Isolde" }),
    );
  });

  it("R2: a broken add-on falls back to the app's portrait", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const Broken = () => {
      throw new Error("boom");
    };
    render(
      <PortraitSlotView modules={[addon("a", { portrait: Broken })]} props={props}>
        <img alt="Isolde" />
      </PortraitSlotView>,
    );
    expect(screen.getByRole("img", { name: "Isolde" })).toBeInTheDocument();
    error.mockRestore();
  });
});
