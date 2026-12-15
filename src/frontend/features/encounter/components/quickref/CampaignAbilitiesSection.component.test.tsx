import { render as baseRender, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { TooltipProvider } from "@/core/components/ui/tooltip";
import { describe, expect, it } from "vitest";
import type { Ability } from "@/core/lib/mechanics";
import { CampaignAbilitiesSection } from "./CampaignAbilitiesSection";

const render = (ui: ReactElement) =>
  baseRender(<TooltipProvider>{ui}</TooltipProvider>);

const ability = (id: string, name: string, slot: string) =>
  ({ id, name, slot, description: `${name} text` }) as Ability;

describe("CampaignAbilitiesSection", () => {
  it("R8: lists the campaign's abilities under their slot", () => {
    render(
      <CampaignAbilitiesSection
        bySlot={{
          bonus: [ability("a", "Jump-Cut", "bonus")],
          reaction: [ability("b", "Snap", "reaction")],
        }}
      />,
    );
    expect(screen.getByText("Bonus action")).toBeInTheDocument();
    expect(screen.getByText("Jump-Cut")).toBeInTheDocument();
    expect(screen.getByText("Reaction")).toBeInTheDocument();
    expect(screen.getByText("Snap")).toBeInTheDocument();
  });

  it("R11: shows nothing when the campaign has none", () => {
    render(<CampaignAbilitiesSection bySlot={{}} />);
    expect(screen.queryByText("Campaign abilities")).not.toBeInTheDocument();
  });
});
