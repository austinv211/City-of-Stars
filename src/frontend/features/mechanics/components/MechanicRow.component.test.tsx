import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MechanicRow } from "./MechanicRow";

const props = {
  title: "Focus",
  enabled: true,
  first: true,
  last: true,
  onToggle: vi.fn(),
  onMove: vi.fn(),
  onEdit: vi.fn(),
  onDelete: vi.fn(),
};

const wrap = (ui: React.ReactNode) => render(<ul>{ui}</ul>);

describe("MechanicRow (add-on base R5)", () => {
  it("R5: an add-on's mechanic names its add-on and can be edited but not deleted or switched off", () => {
    wrap(<MechanicRow {...props} owner="Example" locked />);
    expect(screen.getByText("From Example")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit Focus" })).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "Delete Focus" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "Show Focus to players" }),
    ).toBeDisabled();
  });

  it("R5: the DM's own mechanics keep delete and the switch", () => {
    wrap(<MechanicRow {...props} />);
    expect(screen.getByRole("button", { name: "Delete Focus" })).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Show Focus to players" })).toBeEnabled();
  });

  it("#57: a row the editor can't change offers no Edit", () => {
    wrap(<MechanicRow {...props} onEdit={undefined} owner="Crimson Thirst" locked />);
    expect(screen.queryByRole("button", { name: "Edit Focus" })).toBeNull();
  });
});
