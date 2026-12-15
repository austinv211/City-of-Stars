import { describe, expect, it } from "vitest";
import { isSupported, readData, runHook } from "@/core/addons/addons";
import type { SlotName } from "@/core/addons/contract";
import example, { calls } from "./example";
import { registry } from "./registry";

const SLOTS: SlotName[] = [
  "sheetPanel",
  "characterBadge",
  "encounterSection",
  "campaignPanel",
  "settings",
  "creatorStep",
];

describe("registry (R1, R3, R10)", () => {
  it("R3: Wild Forms and Crimson Thirst are listed as coming soon, without a module", () => {
    const soon = registry.filter((e) => e.listing.status === "coming-soon");
    expect(soon.map((e) => e.listing.id)).toEqual(["wild-forms", "crimson-thirst"]);
    expect(soon.every((e) => !e.load)).toBe(true);
  });

  it("R1: ids are unique and the shape the database accepts", () => {
    const ids = registry.map((e) => e.listing.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9-]{1,39}$/);
  });

  it("R10: the test add-on fills every slot and runs on this contract", async () => {
    const entry = registry.find((e) => e.listing.id === "example");
    const loaded = (await entry?.load?.())?.default;
    expect(loaded).toBe(example);
    expect(isSupported(example)).toBe(true);
    for (const slot of SLOTS)
      expect(example.slots?.[slot], slot).toBeTypeOf("function");
  });

  it("R10: every hook the app calls reaches the test add-on", async () => {
    calls.length = 0;
    await runHook([example], "onRest", {
      campaignId: "c",
      characterId: "x",
      kind: "long",
    });
    await runHook([example], "onTurnStart", {
      campaignId: "c",
      encounterId: "e",
      characterId: "x",
    });
    await runHook([example], "onAbilityUsed", {
      campaignId: "c",
      abilityId: "a",
      characterId: "x",
    });
    expect(calls.map((c) => c.name)).toEqual([
      "onRest",
      "onTurnStart",
      "onAbilityUsed",
    ]);
    expect(
      example.hooks?.characterPortrait?.({ campaignId: "c", characterId: "x" }),
    ).toBeUndefined();
  });

  it("R8: the test add-on moves version 1 data forward", () => {
    expect(readData(example, { data: 3, data_version: 1 })).toEqual({ taps: 3 });
  });
});
