import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { choiceEffectsDoc, DOC_PATH } from "../../../../scripts/ruleset/choice-effects";
import { loadRulesetFromDisk } from "./disk";

describe("docs/references/choice-effects.md", () => {
  it("R13: lists every option and feat with where it's applied, and is up to date", () => {
    const expected = choiceEffectsDoc(loadRulesetFromDisk("dnd-2024").content);
    const actual = readFileSync(DOC_PATH, "utf8").replace(/\r\n/g, "\n");
    // Run `npm run ruleset:effects-doc` when this fails.
    expect(actual).toBe(expected);
  });
});
