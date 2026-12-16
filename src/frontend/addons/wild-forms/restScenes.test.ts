import { describe, expect, it } from "vitest";
import {
  DEFAULT_REST_SCENE,
  REST_SCENES,
  readRestSignal,
  restBits,
  restMs,
  restSceneOf,
} from "./restScenes";

/** Plan wild-forms-addon R8; decision 0065. */
describe("rest scenes (R8)", () => {
  it("R8: offers the eight scenes the developer picked, campfire first", () => {
    expect(REST_SCENES.map((s) => s.id)).toEqual([
      "campfire",
      "bedroll",
      "meditation",
      "cat",
      "dog",
      "tea",
      "song",
      "sprout",
    ]);
    expect(DEFAULT_REST_SCENE).toBe("campfire");
  });

  it("R8: an unknown or unset scene plays the campfire", () => {
    expect(restSceneOf(undefined).id).toBe("campfire");
    expect(restSceneOf("gone").id).toBe("campfire");
    expect(restSceneOf("cat").id).toBe("cat");
  });

  it("R8: a long rest plays longer than a short one; reduced motion is short", () => {
    expect(restMs("short", false)).toBe(2000);
    expect(restMs("long", false)).toBe(3200);
    expect(restMs("long", true)).toBe(900);
  });

  it("R8: particles follow the scene's motion; breathing has none", () => {
    expect(restBits(restSceneOf("campfire"), 2000)).toHaveLength(10);
    expect(restBits(restSceneOf("cat"), 2000)).toHaveLength(0);
    const bits = restBits(restSceneOf("bedroll"), 3200);
    expect(bits.every((b) => b.delay < 3200 / 2)).toBe(true);
  });

  it("R8: only a well-formed rest signal is read; anything else is ignored", () => {
    expect(readRestSignal({ characterId: "x", kind: "long", scene: "cat" })).toEqual({
      characterId: "x",
      kind: "long",
      scene: "cat",
    });
    expect(readRestSignal({ characterId: "x", kind: "nap" })).toBeNull();
    expect(readRestSignal("rest")).toBeNull();
    expect(readRestSignal({ characterId: 3, kind: "short" })).toBeNull();
  });
});
