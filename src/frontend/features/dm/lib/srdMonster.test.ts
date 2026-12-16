import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { indexContent } from "@/lib/ruleset/engine";
import { monsterLibraryRow, monsterNpc } from "./srdMonster";

const monsters = indexContent(loadRulesetFromDisk("dnd-2024").content).all("monster");
const get = (key: string) => {
  const m = monsters.find((x) => x.key === key);
  if (!m) throw new Error(`no ${key}`);
  return m;
};

describe("monsterLibraryRow", () => {
  it("R9: a 2024 stat block becomes a full library row", () => {
    expect(monsterLibraryRow(get("goblin-warrior"))).toMatchObject({
      name: "Goblin Warrior",
      size: "Small",
      type: "fey",
      hp: 10,
      ac: 15,
      speed: 30,
      cr: "1/4",
      xp: 50,
      default_initiative: 2,
      dex_score: 15,
      senses: "Darkvision 60 ft.; Passive Perception 9",
      actions: [
        expect.objectContaining({
          name: "Scimitar",
          attack_bonus: 4,
          damage_dice: "1d6+2",
          damage_type: "Slashing",
        }),
        expect.objectContaining({ name: "Shortbow" }),
        expect.objectContaining({ name: "Nimble Escape (Bonus Action)" }),
      ],
    });
  });

  it("R9: size and type fit the library's pickers", () => {
    expect(monsterLibraryRow(get("swarm-of-bats"))).toMatchObject({ type: "beast" });
    const either = monsters.find((m) => m.size.includes(" or "));
    expect(either && monsterLibraryRow(either).size).toMatch(
      /^(Tiny|Small|Medium|Large|Huge|Gargantuan)$/,
    );
  });

  it("R9: keeps immunities, and notes what the library has no column for", () => {
    const row = monsterLibraryRow(get("awakened-tree"));
    expect(row.description).toContain("Vulnerabilities: Fire");
    const lich = monsterLibraryRow(get("lich"));
    expect(lich.damage_immunities).toEqual(["Necrotic", "Poison"]);
    expect(lich.condition_immunities).toContain("Paralyzed");
  });
});

describe("monsterNpc", () => {
  it("R9: carries the stat block into the encounter, vulnerabilities included", () => {
    expect(monsterNpc(get("awakened-tree"))).toMatchObject({
      name: "Awakened Tree",
      damage_vulnerabilities: ["Fire"],
    });
    const dragon = monsterNpc(get("adult-red-dragon"));
    expect(dragon.initiative).toBe(get("adult-red-dragon").initiative);
    expect(dragon.legendary_actions?.length).toBeGreaterThan(0);
    expect(dragon.damage_immunities).toEqual(["Fire"]);
  });

  it("R5: keeps the creature's size, the first of a choice, for feeding", () => {
    expect(monsterNpc(get("goblin-warrior")).size).toBe("Small");
    expect(monsterNpc(get("adult-red-dragon")).size).toBe("Huge");
  });
});
