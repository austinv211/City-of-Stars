import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Ability, Meter, Trigger } from "@/core/lib/mechanics";
import { MeterDialog } from "./MeterDialog";
import { AbilityDialog } from "./AbilityDialog";
import { TriggerEditor } from "./TriggerEditor";

const will: Meter = {
  id: "will",
  campaign_id: "c",
  scope: "character",
  name: "Will of the Void",
  description: null,
  icon: null,
  color: "indigo",
  min_value: 0,
  max_value: 5,
  start_value: 0,
  enabled: true,
  position: 0,
  created_at: "",
  addon_id: null,
  addon_key: null,
  all_characters: true,
  character_ids: [],
};
const align: Meter = {
  ...will,
  id: "align",
  scope: "party",
  name: "Void Alignment",
  max_value: 10,
};
const wrap: Ability = {
  id: "wrap",
  campaign_id: "c",
  name: "That's a Wrap",
  description: null,
  cost_meter_id: null,
  cost_amount: 0,
  who: "approval",
  slot: null,
  all_characters: true,
  character_ids: [],
  enabled: true,
  position: 0,
  created_at: "",
  addon_id: null,
  addon_key: null,
  requires_meter_id: null,
  requires_value: null,
  transforms: false,
  targets_others: false,
  spell_slot: null,
  concentration: false,
  heals: false,
  effect: null,
};

describe("MeterDialog", () => {
  it("R2: a new meter with its colour and range, previewed live", async () => {
    const onSave = vi.fn(() => Promise.resolve());
    render(<MeterDialog open onOpenChange={vi.fn()} onSave={onSave} />);
    await userEvent.type(screen.getByLabelText("Name"), "Heat");
    await userEvent.click(screen.getByRole("radio", { name: "Party" }));
    await userEvent.click(screen.getByRole("radio", { name: "Copper" }));
    await userEvent.clear(screen.getByLabelText("Highest"));
    await userEvent.type(screen.getByLabelText("Highest"), "3");
    expect(screen.getByRole("meter", { name: "Preview" })).toHaveAttribute(
      "aria-valuemax",
      "3",
    );
    expect(screen.queryByRole("radio", { name: "Violet" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Save meter" }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Heat",
        scope: "party",
        color: "copper",
        max_value: 3,
      }),
    );
  });

  it("R2: says what's wrong and doesn't save", async () => {
    const onSave = vi.fn();
    render(<MeterDialog open onOpenChange={vi.fn()} onSave={onSave} />);
    await userEvent.click(screen.getByRole("button", { name: "Save meter" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Give the meter a name.");
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe("AbilityDialog", () => {
  it("R4: cost, who, slot and characters", async () => {
    const onSave = vi.fn(() => Promise.resolve());
    render(
      <AbilityDialog
        open
        onOpenChange={vi.fn()}
        meters={[will, align]}
        characters={[
          { id: "dana", name: "Dana Cortez" },
          { id: "rio", name: "Rio" },
        ]}
        onSave={onSave}
      />,
    );
    await userEvent.type(screen.getByLabelText("Name"), "Jump-Cut");
    await userEvent.selectOptions(screen.getByLabelText("Costs"), "will");
    await userEvent.clear(screen.getByLabelText("Amount"));
    await userEvent.type(screen.getByLabelText("Amount"), "2");
    expect(screen.getByRole("radio", { name: /Player, DM approves/ })).toBeChecked();
    await userEvent.selectOptions(
      screen.getByLabelText("In an encounter, it uses"),
      "bonus",
    );
    await userEvent.click(screen.getByRole("radio", { name: "Chosen characters" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Dana Cortez" }));
    await userEvent.click(screen.getByRole("button", { name: "Save ability" }));
    expect(onSave).toHaveBeenCalledWith({
      name: "Jump-Cut",
      description: null,
      cost_meter_id: "will",
      cost_amount: 2,
      who: "approval",
      slot: "bonus",
      all_characters: false,
      character_ids: ["dana"],
    });
  });
});

describe("TriggerEditor", () => {
  const base: Trigger = {
    id: "t",
    campaign_id: "c",
    event_kind: "long_rest",
    event_ability_id: null,
    event_meter_id: null,
    event_value: null,
    effect: "subtract",
    amount: "1d6",
    message: null,
    target: "same",
    target_meter_id: "will",
    enabled: true,
    position: 0,
    created_at: "",
    addon_id: null,
    event_condition: null,
    addon_key: null,
    save_ability: null,
    save_dc: null,
  };

  function setup(t: Trigger = base) {
    const onSave = vi.fn(() => Promise.resolve());
    render(
      <TriggerEditor
        open
        onOpenChange={vi.fn()}
        trigger={t}
        meters={[will, align]}
        abilities={[wrap]}
        onSave={onSave}
      />,
    );
    return onSave;
  }

  it("R5: reads as a sentence, and each part opens its own editor", async () => {
    setup();
    const sentence = screen.getByRole("group", { name: "Trigger" });
    expect(sentence).toHaveTextContent(
      "When a long rest ends, subtract 1d6 from their Will of the Void.",
    );
    await userEvent.click(
      within(sentence).getByRole("button", { name: "a long rest ends," }),
    );
    expect(screen.getByLabelText("When")).toHaveValue("long_rest");
  });

  it("R5: amounts are checked as they're typed, with their range", async () => {
    const onSave = setup();
    await userEvent.click(screen.getByRole("button", { name: "subtract 1d6" }));
    const amount = screen.getByLabelText("Amount");
    await userEvent.clear(amount);
    await userEvent.type(amount, "1d4+1");
    expect(screen.getByText("Rolls 2–5")).toBeInTheDocument();
    await userEvent.clear(amount);
    await userEvent.type(amount, "lots");
    expect(
      screen.getByText("Type a number or dice, like 2, 1d6 or 1d4+1"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save trigger" })).toBeDisabled();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("R5: a DM message is typed in place, up to 120 characters, with a count", async () => {
    const onSave = setup();
    await userEvent.click(screen.getByRole("button", { name: "subtract 1d6" }));
    await userEvent.selectOptions(screen.getByLabelText("Do"), "notify");
    await userEvent.type(screen.getByLabelText("Message"), "The ritual completes.");
    expect(screen.getByText("21 / 120")).toBeInTheDocument();
    expect(screen.getByLabelText("Message")).toHaveAttribute("maxLength", "120");
    await userEvent.click(screen.getByRole("button", { name: "Save trigger" }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ effect: "notify", message: "The ritual completes." }),
    );
  });

  it("R5: a meter reaching a value, into a party meter", async () => {
    const onSave = setup();
    await userEvent.click(screen.getByRole("button", { name: "a long rest ends," }));
    await userEvent.selectOptions(screen.getByLabelText("When"), "meter_reaches");
    await userEvent.selectOptions(screen.getByLabelText("Meter"), "will");
    await userEvent.clear(screen.getByLabelText("Reaches"));
    await userEvent.type(screen.getByLabelText("Reaches"), "5");
    await userEvent.click(
      screen.getByRole("button", { name: /their Will of the Void/ }),
    );
    await userEvent.selectOptions(screen.getByLabelText("Change"), "align");
    expect(screen.getByRole("group", { name: "Trigger" })).toHaveTextContent(
      "When Will of the Void reaches 5, subtract 1d6 from Void Alignment.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Save trigger" }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        event_kind: "meter_reaches",
        event_meter_id: "will",
        event_value: 5,
        target: "party",
        target_meter_id: "align",
      }),
    );
  });
});
