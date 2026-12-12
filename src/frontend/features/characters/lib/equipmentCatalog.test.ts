import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { indexContent } from "@/lib/ruleset/engine";
import {
  equipmentCatalog,
  findEquipment,
  matchItem,
  parseWeight,
  searchEquipment,
} from "./equipmentCatalog";

const catalog = equipmentCatalog(indexContent(loadRulesetFromDisk("dnd-2024").content));

describe("equipment catalog", () => {
  it("R4: holds every SRD weapon, armor and gear item", () => {
    const kinds = new Set(catalog.map((e) => e.kind));
    expect(kinds).toEqual(new Set(["weapon", "armor", "gear", "tool"]));
    expect(catalog.length).toBeGreaterThan(140);
  });

  it("R4: summaries give the stats that matter at the table", () => {
    expect(findEquipment(catalog, "Trident")?.summary).toBe(
      "1d8 piercing · Thrown (Range 20/60), Versatile (1d10) · Topple",
    );
    expect(findEquipment(catalog, "Chain Mail")?.summary).toBe(
      "AC 16 · Str 13 · Stealth disadvantage",
    );
    expect(findEquipment(catalog, "Studded Leather Armor")?.summary).toBe(
      "AC 12 + Dex",
    );
    expect(findEquipment(catalog, "Shield")?.summary).toBe("+2 AC");
  });

  it("R4: weights become numbers", () => {
    expect(parseWeight("1½ lb.")).toBe(1.5);
    expect(parseWeight("¼ lb.")).toBe(0.25);
    expect(parseWeight("65 lb.")).toBe(65);
    expect(parseWeight("—")).toBeNull();
    expect(findEquipment(catalog, "chain mail")?.weight).toBe(55);
    expect(findEquipment(catalog, "Rope")?.weight).toBe(5);
  });

  it("R4: search ranks names that start with the query first", () => {
    const names = searchEquipment(catalog, "spear").map((e) => e.name);
    expect(names[0]).toBe("Spear");
    expect(searchEquipment(catalog, "  ")).toEqual([]);
    expect(searchEquipment(catalog, "pack").length).toBeGreaterThanOrEqual(7);
  });

  it("R4: starting-equipment names find their item, however the class words them", () => {
    const weightOf = (name: string) => matchItem(catalog, name)?.weight;
    expect(weightOf("Traveler's Clothes")).toBe(4);
    expect(weightOf("Iron Pot")).toBe(10);
    expect(weightOf("Book (prayers)")).toBe(5);
    expect(weightOf("Thieves' Tools")).toBe(1);
    expect(matchItem(catalog, "Arrow")?.name).toBe("Arrows (20)");
    expect(matchItem(catalog, "Holy Symbol")?.name).toMatch(/^Holy Symbol \(/);
    expect(matchItem(catalog, "Arcane Focus (Quarterstaff)")?.name).toBe(
      "Arcane Focus (Staff)",
    );
    expect(matchItem(catalog, "Artisan's Tools (your chosen kind)")).toBeUndefined();
  });
});
