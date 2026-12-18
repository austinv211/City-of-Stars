import { describe, expect, it } from "vitest";
import { editableTrigger } from "./triggerDraft";
import { triggerSentence, type SentenceNames } from "./triggerSentence";
import type { Trigger } from "@/core/lib/mechanics";

const names: SentenceNames = {
  meter: (id) =>
    ({ w: "Will of the Void", a: "Void Alignment" })[id ?? ""] ?? "a meter",
  ability: (id) => ({ s: "That's a Wrap" })[id ?? ""] ?? "a power",
};

function t(p: Partial<Trigger>): Trigger {
  return {
    id: "t",
    campaign_id: "c",
    event_kind: "long_rest",
    event_ability_id: null,
    event_meter_id: null,
    event_value: null,
    effect: "add",
    amount: "1",
    message: null,
    target: "same",
    target_meter_id: "w",
    enabled: true,
    position: 0,
    created_at: "",
    addon_id: null,
    addon_key: null,
    event_condition: null,
    save_ability: null,
    save_dc: null,
    ...p,
  };
}

const text = (tr: Trigger) =>
  triggerSentence(tr, names)
    .map((p) => p.text)
    .join(" ");

describe("triggerSentence", () => {
  it("R5: rests read as a sentence", () => {
    expect(text(t({ effect: "subtract", amount: "1d6" }))).toBe(
      "When a long rest ends, subtract 1d6 from their Will of the Void.",
    );
  });

  it("Wild Forms R5: an encounter's end, for anyone or only those in Wild Shape", () => {
    const ended = t({ event_kind: "encounter_ended", effect: "add", amount: "1" });
    expect(text(ended)).toBe(
      "When an encounter ends, add 1 to their Will of the Void.",
    );
    expect(text({ ...ended, event_condition: "wild_shape" })).toBe(
      "When an encounter ends with them in Wild Shape, add 1 to their Will of the Void.",
    );
  });

  it("#57 R5: a turn-start save reads back, with its meter condition", () => {
    const save = t({
      event_kind: "turn_started",
      event_meter_id: "a",
      event_value: 5,
      effect: "request_save",
      save_ability: "wisdom",
      save_dc: 15,
      amount: "1",
    });
    expect(text(save)).toBe(
      "When their turn starts with Void Alignment at 5 or more, ask for a DC 15 Wisdom save; if it fails, set their Will of the Void to 1.",
    );
    expect(text({ ...save, event_meter_id: null })).toMatch(
      /^When their turn starts, ask/,
    );
  });

  it("#57: the DM's editor leaves turn-start saves alone; others it edits", () => {
    expect(
      editableTrigger(t({ event_kind: "turn_started", effect: "request_save" })),
    ).toBe(false);
    expect(editableTrigger(t({ effect: "request_save" }))).toBe(false);
    expect(editableTrigger(t({}))).toBe(true);
  });

  it("R5: an ability reaching every character", () => {
    expect(
      text(
        t({
          event_kind: "ability_used",
          event_ability_id: "s",
          amount: "3",
          target: "all",
        }),
      ),
    ).toBe("When That's a Wrap is used, add 3 to every character's Will of the Void.");
    expect(text(t({ event_kind: "ability_used", amount: "3" }))).toBe(
      "When any ability is used, add 3 to their Will of the Void.",
    );
  });

  it("R5: a meter reaching a value, into a party meter", () => {
    expect(
      text(
        t({
          event_kind: "meter_reaches",
          event_meter_id: "w",
          event_value: 5,
          target: "party",
          target_meter_id: "a",
        }),
      ),
    ).toBe("When Will of the Void reaches 5, add 1 to Void Alignment.");
  });

  it("R5: resets and DM messages", () => {
    expect(text(t({ effect: "reset_min", event_kind: "short_rest" }))).toBe(
      "When a short rest ends, reset their Will of the Void to its minimum.",
    );
    expect(
      text(
        t({
          effect: "notify",
          message: "loses control for 1 turn",
          target_meter_id: null,
        }),
      ),
    ).toBe('When a long rest ends, tell the DM "loses control for 1 turn".');
  });

  it("R5: a message that ends its own sentence isn't given a second full stop", () => {
    expect(
      text(
        t({
          effect: "notify",
          message: "The ritual completes.",
          target_meter_id: null,
        }),
      ),
    ).toBe('When a long rest ends, tell the DM "The ritual completes."');
  });

  it("R5: each part can be tapped to change it", () => {
    expect(
      triggerSentence(t({}), names)
        .filter((p) => p.part)
        .map((p) => p.part),
    ).toEqual(["event", "effect", "target"]);
  });
});
