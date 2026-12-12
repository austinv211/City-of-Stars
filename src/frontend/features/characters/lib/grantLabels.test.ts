import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { indexContent } from "@/lib/ruleset/engine";
import { proficiencyOptions } from "./grantLabels";

const options = proficiencyOptions(
  indexContent(loadRulesetFromDisk("dnd-2024").content),
);

describe("proficiencyOptions", () => {
  it("R6: offers the 2024 languages, including the rare ones", () => {
    expect(options.languages).toEqual(
      expect.arrayContaining([
        "Common",
        "Common Sign Language",
        "Draconic",
        "Thieves' Cant",
        "Primordial",
      ]),
    );
  });

  it("R6: offers the 2024 tools, gaming sets and instruments", () => {
    expect(options.tools).toEqual(
      expect.arrayContaining([
        "Thieves' Tools",
        "Herbalism Kit",
        "Lute",
        "Dice (gaming set)",
      ]),
    );
  });

  it("R6: armor and weapons use the labels the creator stores", () => {
    expect(options.armor).toEqual([
      "Light Armor",
      "Medium Armor",
      "Heavy Armor",
      "Shields",
    ]);
    expect(options.weapons.slice(0, 2)).toEqual(["Simple Weapons", "Martial Weapons"]);
    expect(options.weapons).toContain("Longsword");
  });
});
