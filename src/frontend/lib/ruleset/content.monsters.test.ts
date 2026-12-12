import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "./disk";
import { indexContent } from "./engine";

const monsters = indexContent(loadRulesetFromDisk("dnd-2024").content).all("monster");
const get = (key: string) => {
  const m = monsters.find((x) => x.key === key);
  if (!m) throw new Error(`no ${key}`);
  return m;
};

describe("2024 SRD monsters", () => {
  it("R9: holds every stat block from the SRD and its animals", () => {
    expect(monsters.length).toBe(330);
    expect(monsters.filter((m) => m.actions.length + m.reactions.length === 0)).toEqual(
      [],
    );
  });

  it("R9: reads AC, HP, initiative, scores and CR from the 2024 block", () => {
    expect(get("aboleth")).toMatchObject({
      ac: 17,
      hp: 150,
      hitDice: "20d10 + 40",
      initiative: 7,
      cr: "10",
      xp: 5900,
      walkSpeed: 10,
      scores: { strength: 21, dexterity: 9, intelligence: 18 },
    });
    expect(get("aboleth").legendaryActions.map((a) => a.name)).toEqual([
      "Lash",
      "Psychic Drain",
    ]);
  });

  it("R9: attacks carry their bonus and dice", () => {
    expect(get("goblin-warrior").actions[0]).toMatchObject({
      name: "Scimitar",
      attackBonus: 4,
      damageDice: "1d6+2",
      damageType: "Slashing",
    });
    expect(get("goblin-warrior").bonusActions.map((a) => a.name)).toEqual([
      "Nimble Escape",
    ]);
  });

  it("R9: survives the SRD's malformed ability cells", () => {
    expect(get("ancient-red-dragon").scores).toMatchObject({
      dexterity: 10,
      wisdom: 15,
    });
    expect(get("will-o-wisp").scores.strength).toBe(1);
  });

  it("R9: splits damage from condition immunities", () => {
    expect(get("lich").damageImmunities).toEqual(["Necrotic", "Poison"]);
    expect(get("lich").conditionImmunities).toContain("Paralyzed");
  });
});
