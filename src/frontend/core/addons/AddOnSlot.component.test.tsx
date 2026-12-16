import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { CONTRACT_VERSION, type AddOn } from "./contract";
import { AddOnSlotView } from "./AddOnSlot";

const addon = (id: string, slots: AddOn["slots"]): AddOn => ({
  id,
  version: 1,
  contractVersion: CONTRACT_VERSION,
  mechanics: {},
  slots,
});

describe("AddOnSlot (R9)", () => {
  it("R9: a slot that throws shows a short fallback; the others still render", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const Broken = () => {
      throw new Error("boom");
    };
    const Fine = ({ characterId }: { characterId: string }) => (
      <p>Panel for {characterId}</p>
    );
    render(
      <AddOnSlotView
        modules={[
          addon("broken", { sheetPanel: Broken }),
          addon("fine", { sheetPanel: Fine }),
        ]}
        names={{ broken: "Broken Thing" }}
        name="sheetPanel"
        props={{ campaignId: "c", characterId: "x", canEdit: true }}
      />,
    );
    expect(screen.getByText("Panel for x")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Broken Thing hit a problem.");
    error.mockRestore();
  });

  it("R1: renders nothing when no add-on fills the slot", () => {
    const { container } = render(
      <AddOnSlotView
        modules={[addon("a", {})]}
        names={{}}
        name="campaignPanel"
        props={{ campaignId: "c", isDM: false }}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
