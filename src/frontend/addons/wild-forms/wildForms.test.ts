import { describe, expect, it } from "vitest";
import wildForms from "./index";
import { isDruid } from "./druids";

/** Plan sheet-addon-polish; decisions 0086 and 0087. */
describe("Wild Forms module", () => {
  it("R1: ultimate forms sit at the top of the sheet; the rest stays below", () => {
    expect(wildForms.slots?.sheetTop).toBeDefined();
    expect(wildForms.slots?.sheetPanel).toBeDefined();
    expect(wildForms.slots?.sheetTop).not.toBe(wildForms.slots?.sheetPanel);
  });

  it("R3: Evolution is drawn by its panel and shown on Druids only", () => {
    expect(wildForms.drawsMeters).toContain("evolution");
    const shows = wildForms.showsMeter;
    expect(shows?.("evolution", { class: "Fighter" })).toBe(false);
    expect(shows?.("evolution", { class: null })).toBe(false);
    expect(shows?.("evolution", { class: "Druid" })).toBe(true);
    expect(shows?.("evolution", { class: "druid" })).toBe(true);
  });

  it("R3: a Druid is a character whose class is Druid, in any case", () => {
    expect(isDruid("Druid")).toBe(true);
    expect(isDruid(" DRUID ")).toBe(true);
    expect(isDruid("Fighter")).toBe(false);
    expect(isDruid(null)).toBe(false);
  });
});
