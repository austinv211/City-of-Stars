import { describe, expect, it, vi } from "vitest";
import { CONTRACT_VERSION, type AddOn } from "./contract";
import {
  collectSlots,
  drawnByAddOn,
  isSupported,
  meterShown,
  readData,
  restLimit,
  restSceneBy,
  runCreatedHooks,
  runHook,
  withDefaults,
} from "./addons";

const base = (over: Partial<AddOn> = {}): AddOn => ({
  id: "test",
  version: 1,
  contractVersion: CONTRACT_VERSION,
  mechanics: {},
  ...over,
});

describe("contract version (R9)", () => {
  it("R9: an add-on built for another contract version isn't supported", () => {
    expect(isSupported(base())).toBe(true);
    expect(isSupported(base({ contractVersion: CONTRACT_VERSION + 1 }))).toBe(false);
  });
});

describe("stored data (R8)", () => {
  it("R8: older data runs through migrate; current data is left alone", () => {
    const migrate = vi.fn((data: unknown) => ({ ...(data as object), moved: true }));
    const addon = base({ version: 3, migrate });
    expect(readData(addon, { data: { a: 1 }, data_version: 1 })).toEqual({
      a: 1,
      moved: true,
    });
    expect(migrate).toHaveBeenCalledWith({ a: 1 }, 1);
    migrate.mockClear();
    expect(readData(addon, { data: { a: 2 }, data_version: 3 })).toEqual({ a: 2 });
    expect(migrate).not.toHaveBeenCalled();
  });

  it("R8: older data with no migrate is kept as it is", () => {
    expect(readData(base({ version: 2 }), { data: { a: 1 }, data_version: 1 })).toEqual(
      { a: 1 },
    );
  });
});

describe("settings (R1, R5)", () => {
  it("R1: stored settings fill in from the schema's defaults", () => {
    const schema = {
      hard: { kind: "boolean" as const, label: "Hard mode", default: false },
      dc: { kind: "number" as const, label: "DC", default: 15 },
    };
    expect(withDefaults(schema, { dc: 12 })).toEqual({ hard: false, dc: 12 });
    expect(withDefaults(undefined, { x: 1 })).toEqual({ x: 1 });
  });
});

describe("slots and hooks (R1, R9)", () => {
  const Panel = () => null;

  it("R1: a slot lists each loaded add-on's component, in order", () => {
    const a = base({ id: "a", slots: { sheetPanel: Panel } });
    const b = base({ id: "b" });
    expect(collectSlots([a, b], "sheetPanel")).toEqual([{ id: "a", Component: Panel }]);
  });

  it("R9: one add-on's failing hook doesn't stop the others", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const good = vi.fn();
    const a = base({
      id: "a",
      hooks: {
        onRest: () => {
          throw new Error("boom");
        },
      },
    });
    const b = base({ id: "b", hooks: { onRest: good } });
    const ctx = { campaignId: "c", characterId: "x", kind: "long" as const, sceneBy: null };
    await runHook([a, b], "onRest", ctx);
    expect(good).toHaveBeenCalledWith(ctx);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("meters an add-on draws (Crimson Thirst; decision 0079)", () => {
  const meter = (addon_id: string | null, addon_key: string | null) => ({ addon_id, addon_key });

  it("R2: core leaves a meter to the add-on that says it draws it", () => {
    const addons = [base({ id: "ct", drawsMeters: ["hunger"] })];
    expect(drawnByAddOn(addons, meter("ct", "hunger"))).toBe(true);
    expect(drawnByAddOn(addons, meter("ct", "other"))).toBe(false);
    expect(drawnByAddOn(addons, meter("wf", "hunger"))).toBe(false);
    expect(drawnByAddOn(addons, meter(null, null))).toBe(false);
  });

  it("R3 (0087): an add-on can hide its meter from a character it doesn't fit", () => {
    const addons = [
      base({ id: "wf", showsMeter: (key, c) => key !== "evolution" || c.class === "Druid" }),
    ];
    expect(meterShown(addons, meter("wf", "evolution"), { class: "Fighter" })).toBe(false);
    expect(meterShown(addons, meter("wf", "evolution"), { class: "Druid" })).toBe(true);
    expect(meterShown(addons, meter("wf", "other"), { class: "Fighter" })).toBe(true);
    expect(meterShown(addons, meter(null, null), { class: "Fighter" })).toBe(true);
  });
});

describe("rest limits (Crimson Thirst R8; decision 0079)", () => {
  const ctx = { campaignId: "c", characterId: "me" };

  it("R8: the first add-on with a reason stops the rest healing", async () => {
    const addons = [
      base({ id: "a", hooks: { restLimit: () => Promise.resolve(null) } }),
      base({ id: "b", hooks: { restLimit: () => Promise.resolve("A vampire heals only with Hunger.") } }),
    ];
    expect(await restLimit(addons, ctx)).toBe("A vampire heals only with Hunger.");
  });

  it("R8: with no reason, or a hook that fails, the rest heals as usual", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const addons = [base({ hooks: { restLimit: () => Promise.reject(new Error("x")) } }), base()];
    expect(await restLimit(addons, ctx)).toBeNull();
    warn.mockRestore();
  });
});

describe("rest scenes (Crimson Thirst R10; decision 0085)", () => {
  const rest = { campaignId: "c", characterId: "x", kind: "long" as const };

  it("R10: the first add-on that claims a rest's scene plays it", async () => {
    const addons = [
      base({ id: "a", hooks: { claimsRestScene: () => Promise.resolve(false) } }),
      base({ id: "b", hooks: { claimsRestScene: () => Promise.resolve(true) } }),
      base({ id: "c", hooks: { claimsRestScene: () => Promise.resolve(true) } }),
    ];
    expect(await restSceneBy(addons, rest)).toBe("b");
  });

  it("R10: no claim, or a claim that fails, leaves the scene to no one", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const addons = [
      base({ id: "a", hooks: { claimsRestScene: () => Promise.reject(new Error("x")) } }),
      base({ id: "b" }),
    ];
    expect(await restSceneBy(addons, rest)).toBeNull();
    warn.mockRestore();
  });
});

describe("creator choices (Crimson Thirst R1; decision 0079)", () => {
  it("R1: each add-on hears about the new character with its own choice only", async () => {
    const a = vi.fn();
    const b = vi.fn();
    await runCreatedHooks(
      [base({ id: "a", hooks: { onCharacterCreated: a } }), base({ id: "b", hooks: { onCharacterCreated: b } })],
      { campaignId: "c", characterId: "new" },
      { a: true },
    );
    expect(a).toHaveBeenCalledWith({ campaignId: "c", characterId: "new", choice: true });
    expect(b).toHaveBeenCalledWith({ campaignId: "c", characterId: "new", choice: undefined });
  });
});
