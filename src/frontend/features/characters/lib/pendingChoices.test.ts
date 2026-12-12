import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { buildCharacter, indexContent, type Selection } from "@/lib/ruleset/engine";
import { EMPTY_HOLDINGS } from "./buildSync";
import { inferDecisions, promptChoices } from "./pendingChoices";

/** The sheet's "Choices to make" for characters made before builds (R6, decision 0006). */

const ruleset = indexContent(loadRulesetFromDisk("dnd-2024").content);
const rogue: Selection = {
  species: "human",
  background: "criminal",
  class: "rogue",
  subclass: null,
  level: 1,
  backgroundAbilities: { dexterity: 2, intelligence: 1 },
};

const open = (holdings: typeof EMPTY_HOLDINGS) => {
  const decisions = inferDecisions(ruleset, rogue, {}, holdings);
  return promptChoices(buildCharacter(ruleset, rogue, decisions)).map((c) => c.label);
};

describe("pending choices on the sheet", () => {
  it("R6: picks the old wizard already made count as made", () => {
    const labels = open({
      ...EMPTY_HOLDINGS,
      skills: ["Acrobatics", "Insight", "Investigation", "Perception", "Athletics"].map(
        (skill) => ({ skill, is_expertise: false }),
      ),
      languages: ["Common", "Elvish", "Dwarvish"],
      features: ["Tough"],
    });
    expect(labels).not.toContain("Skills");
    expect(labels).not.toContain("Standard languages");
    expect(labels).not.toContain("Versatile");
    expect(labels).toContain("Expertise");
  });

  it("R6: starting equipment and ability increases are never asked again", () => {
    const labels = open(EMPTY_HOLDINGS);
    expect(labels).toContain("Skills");
    expect(labels).not.toContain("Starting equipment");
  });
});
