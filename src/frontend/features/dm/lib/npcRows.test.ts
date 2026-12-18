import { describe, expect, it } from "vitest";
import { npcInsertRow, rowToNpc, type NpcDraft, type ParticipantRow } from "./npcRows";

/** Plan encounter-manager-refactor R1 (#61): a template's NPCs survive a run. */
describe("npcRows", () => {
  const wolf: NpcDraft = {
    name: "Dire Wolf",
    size: "Large",
    hp: 37,
    ac: 14,
    initiative: 2,
    dex_score: 15,
    legendary_actions: [{ name: "Howl", desc: "Frightening howl." }],
    damage_resistances: ["cold"],
    damage_immunities: [],
    damage_vulnerabilities: ["fire"],
    nickname: "Big Grey",
  };

  it("R1: a draft round-trips through an insert row, defenses included", () => {
    const row = npcInsertRow("enc", wolf, 4);
    expect(row).toMatchObject({
      encounter_id: "enc",
      initiative_order: 4,
      hp_current: 37,
      hp_max: 37,
      is_player: false,
      legendary_actions_max: 3,
      legendary_actions_remaining: 3,
    });
    const back = rowToNpc({ ...row, initiative_score: 2 } as unknown as ParticipantRow);
    expect(back).toMatchObject({
      name: "Dire Wolf",
      size: "Large",
      hp: 37,
      damage_resistances: ["cold"],
      damage_vulnerabilities: ["fire"],
      nickname: "Big Grey",
    });
  });

  it("R1: without legendary actions the budget is zero", () => {
    const row = npcInsertRow("enc", { ...wolf, legendary_actions: [] }, 0);
    expect(row).toMatchObject({ legendary_actions: null, legendary_actions_max: 0 });
  });
});
