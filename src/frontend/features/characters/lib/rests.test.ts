import { describe, expect, it } from "vitest";
import { longRestChanges } from "./rests";

describe("longRestChanges", () => {
  it("R7: restores all HP and every Hit Point Die (2024), not half", () => {
    const c = { level: 4, hp_max: 30, hit_dice_current: 1, exhaustion: 0 };
    expect(longRestChanges(c)).toMatchObject({ hp_current: 30, hit_dice_current: 4 });
  });

  it("R7: removes one level of Exhaustion and clears death saves", () => {
    const c = { level: 1, hp_max: 8, hit_dice_current: 0, exhaustion: 2 };
    expect(longRestChanges(c)).toMatchObject({
      exhaustion: 1,
      death_save_successes: 0,
      death_save_failures: 0,
    });
    expect(longRestChanges({ ...c, exhaustion: 0 }).exhaustion).toBe(0);
  });

  it("R11: leaves the old Will column alone; the campaign's rest triggers change meters", () => {
    const c = { level: 3, hp_max: 20, hit_dice_current: 3, exhaustion: 0 };
    expect(longRestChanges(c)).not.toHaveProperty("will_of_void");
  });

  it("Wild Forms R1b: a Long Rest ends any form", () => {
    const c = { level: 3, hp_max: 20, hit_dice_current: 3, exhaustion: 0 };
    expect(longRestChanges(c).transformation).toBeNull();
  });

  it("Crimson Thirst R8: a rest an add-on limits restores no HP or Hit Dice, but the rest still happens", () => {
    const c = { level: 3, hp_max: 20, hit_dice_current: 1, exhaustion: 2 };
    const changes = longRestChanges(c, { heals: false });
    expect(changes).not.toHaveProperty("hp_current");
    expect(changes).not.toHaveProperty("hit_dice_current");
    expect(changes).toMatchObject({ exhaustion: 1, transformation: null });
  });
});
