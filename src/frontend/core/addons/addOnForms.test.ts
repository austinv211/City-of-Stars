import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { indexContent } from "@/lib/ruleset/engine";
import type { CampaignAddOnRow } from "@/core/lib/addonsApi";
import { collectAddOnForms, grantedForms } from "./addOnForms";
import { CONTRACT_VERSION, type AddOn, type AddOnForm } from "./contract";

/** Forms add-ons bring to core (Wild Forms R4; decision 0064). */

const wolf = indexContent(loadRulesetFromDisk("dnd-2024").content).get("monster", "wolf");
if (!wolf) throw new Error("no wolf");

const stag: AddOnForm = {
  key: "custom:stag",
  block: { ...wolf, key: "custom:stag", name: "Moonlit Stag" },
  kind: "form",
  granted: ["isolde"],
};
const wyrm: AddOnForm = { ...stag, key: "custom:wyrm", kind: "ultimate" };

const module = (over: Partial<AddOn> = {}): AddOn => ({
  id: "wild-forms",
  version: 1,
  contractVersion: CONTRACT_VERSION,
  mechanics: {},
  forms: (data) => (data as { forms: AddOnForm[] }).forms,
  ...over,
});
const row = (over: Partial<CampaignAddOnRow> = {}): CampaignAddOnRow => ({
  addon_id: "wild-forms",
  enabled: true,
  settings: {},
  data: { forms: [stag, wyrm] },
  data_version: 1,
  ...over,
});

describe("collectAddOnForms", () => {
  it("R4: reads forms from each add-on switched on, from its campaign data", () => {
    expect(collectAddOnForms([module()], [row()]).map((f) => f.key)).toEqual([
      "custom:stag",
      "custom:wyrm",
    ]);
  });

  it("R4: an add-on switched off, or one without forms, brings none", () => {
    expect(collectAddOnForms([module()], [row({ enabled: false })])).toEqual([]);
    expect(collectAddOnForms([module({ forms: undefined })], [row()])).toEqual([]);
    expect(collectAddOnForms([], [row()])).toEqual([]);
  });

  it("R4: older campaign data runs through the add-on's migrate first", () => {
    const migrate = (data: unknown) => ({ forms: (data as { old: AddOnForm[] }).old });
    const m = module({ version: 2, migrate });
    const forms = collectAddOnForms([m], [row({ data: { old: [stag] } })]);
    expect(forms.map((f) => f.key)).toEqual(["custom:stag"]);
  });

  it("R4: bad data from one add-on brings no forms rather than breaking the sheet", () => {
    const m = module({ forms: () => [{ ...stag, key: "" }] });
    expect(collectAddOnForms([m], [row()])).toEqual([]);
  });
});

describe("grantedForms", () => {
  it("R4: a character gets only the forms of that kind granted to them", () => {
    const forms = [stag, wyrm];
    expect(grantedForms(forms, "isolde", "form")).toEqual(["custom:stag"]);
    expect(grantedForms(forms, "isolde", "ultimate")).toEqual(["custom:wyrm"]);
    expect(grantedForms(forms, "corin", "form")).toEqual([]);
  });
});
