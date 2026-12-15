import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CampaignLog, type CampaignLogEntry } from "./CampaignLog";

const entry = (p: Partial<CampaignLogEntry>): CampaignLogEntry => ({
  id: "1",
  meter_name: "Void Alignment",
  old_value: 4,
  new_value: 5,
  cause: "Trigger",
  changed_at: "2026-12-16T10:00:00Z",
  ...p,
});

describe("CampaignLog", () => {
  it("R9: each party meter change with its cause", () => {
    render(
      <CampaignLog
        entries={[
          entry({}),
          entry({ id: "2", old_value: 5, new_value: 3, cause: "DM" }),
        ]}
      />,
    );
    expect(screen.getByText("Void Alignment 4 → 5")).toBeInTheDocument();
    expect(screen.getByText("Trigger")).toBeInTheDocument();
    expect(screen.getByText("Void Alignment 5 → 3")).toBeInTheDocument();
    expect(screen.getByText("DM")).toBeInTheDocument();
  });

  it("R9: says so when nothing has changed yet", () => {
    render(<CampaignLog entries={[]} />);
    expect(screen.getByText("No party meter has changed yet.")).toBeInTheDocument();
  });
});
