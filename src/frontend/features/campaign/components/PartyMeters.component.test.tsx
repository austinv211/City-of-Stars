import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Meter } from "@/core/lib/mechanics";
import { PartyMeters } from "./PartyMeters";

const meter = (p: Partial<Meter>): Meter => ({
  id: "align",
  campaign_id: "c",
  scope: "party",
  name: "Void Alignment",
  description: null,
  icon: null,
  color: "indigo",
  min_value: 0,
  max_value: 10,
  start_value: 0,
  enabled: true,
  position: 0,
  created_at: "",
  addon_id: null,
  addon_key: null,
  all_characters: true,
  character_ids: [],
  ...p,
});

describe("PartyMeters", () => {
  it("R2: shows each party meter, not character meters", () => {
    render(
      <PartyMeters
        meters={[meter({}), meter({ id: "will", scope: "character", name: "Will" })]}
        values={[
          {
            id: "v",
            meter_id: "align",
            character_id: null,
            value: 4,
            notes: null,
            updated_at: "",
          },
        ]}
        isDM={false}
        onSet={vi.fn()}
      />,
    );
    expect(screen.getByRole("meter", { name: "Void Alignment" })).toHaveAttribute(
      "aria-valuenow",
      "4",
    );
    expect(screen.queryByRole("meter", { name: "Will" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Raise/ })).toBeNull();
  });

  it("R7: the DM raises a party meter by hand", async () => {
    const onSet = vi.fn();
    render(<PartyMeters meters={[meter({})]} values={[]} isDM onSet={onSet} />);
    await userEvent.click(screen.getByRole("button", { name: "Raise Void Alignment" }));
    expect(onSet).toHaveBeenCalledWith("align", 1);
  });

  it("R11: no party meters, nothing shows", () => {
    const { container } = render(
      <PartyMeters meters={[]} values={[]} isDM onSet={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
