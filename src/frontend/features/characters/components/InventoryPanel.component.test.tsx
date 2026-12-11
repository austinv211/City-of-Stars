import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InventoryPanel } from "./InventoryPanel";
import type { EquipmentEntry } from "../lib/equipmentCatalog";

vi.mock("@/core/context/CampaignContext", () => ({
  useCampaign: () => ({ campaign: null }),
}));

const catalog: EquipmentEntry[] = [
  {
    kind: "armor",
    key: "chain-mail",
    name: "Chain Mail",
    summary: "AC 16 · Str 13 · Stealth disadvantage",
    weight: 55,
    cost: "75 GP",
  },
  {
    kind: "gear",
    key: "rope",
    name: "Rope",
    summary: "Rope has 2 HP",
    weight: 5,
    cost: "1 GP",
  },
];

describe("InventoryPanel", () => {
  it("R4: search offers 2024 items with their stats, and picking one fills its weight", async () => {
    render(
      <InventoryPanel
        characterId="c"
        items={[]}
        onRefresh={vi.fn()}
        catalog={catalog}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Add/ }));
    await userEvent.type(
      screen.getByRole("textbox", { name: "Search items" }),
      "chain",
    );
    expect(screen.getByText("2024 rules")).toBeInTheDocument();
    expect(screen.getByText(/AC 16 · Str 13/)).toBeInTheDocument();
    expect(screen.queryByText("Rope")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Chain Mail/ }));
    expect(screen.getByLabelText("Weight (lb)")).toHaveValue(55);
  });
});
