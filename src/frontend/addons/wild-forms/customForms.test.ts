import { describe, expect, it } from "vitest";
import type { MonsterContent } from "@/addons/sdk";
import {
  blankForm,
  formFrom,
  limitWarnings,
  readCampaignForms,
  statsOf,
  toAddOnForms,
  toggleHidden,
  upsertForm,
  withStats,
  type CustomForm,
} from "./customForms";

/** Custom forms (plan wild-forms-addon R4; decisions 0062, 0063, 0064). */

const elk: MonsterContent = {
  kind: "monster",
  key: "elk",
  name: "Elk",
  summary: "Large Beast, Unaligned · CR 1/4",
  source: { book: "SRD 5.2.1", urls: [], confidence: "srd" },
  size: "Large",
  type: "Beast",
  alignment: "Unaligned",
  ac: 10,
  initiative: 0,
  hp: 11,
  speed: "50 ft.",
  walkSpeed: 50,
  scores: {
    strength: 16,
    dexterity: 10,
    constitution: 12,
    intelligence: 2,
    wisdom: 10,
    charisma: 6,
  },
  senses: "Passive Perception 10",
  languages: "None",
  cr: "1/4",
  xp: 50,
  resistances: [],
  vulnerabilities: [],
  damageImmunities: [],
  conditionImmunities: [],
  traits: [],
  actions: [{ name: "Ram", desc: "Melee Attack Roll: +5", attackBonus: 5 }],
  bonusActions: [],
  reactions: [],
  legendaryActions: [],
};

const stag = (over: Partial<CustomForm> = {}): CustomForm => ({
  ...formFrom("stag", elk),
  granted: ["isolde"],
  ...over,
});

describe("starting a form", () => {
  it("R4: from a Beast, the form copies its stat block under its own key", () => {
    const f = formFrom("stag", elk);
    expect(f.from).toBe("elk");
    expect(f.kind).toBe("form");
    expect(f.block.key).toBe("custom:stag");
    expect(f.block.actions[0].name).toBe("Ram");
    expect(f.granted).toEqual([]);
  });

  it("R4: from scratch, a plain Medium Beast the DM fills in", () => {
    const f = blankForm("ash");
    expect(f.from).toBeNull();
    expect(f.block).toMatchObject({ key: "custom:ash", size: "Medium", cr: "0" });
    expect(f.block.walkSpeed).toBe(30);
  });
});

describe("editing stats", () => {
  it("R4: name, AC, HP, scores and speeds change; the speed line follows", () => {
    const stats = { ...statsOf(elk), name: "Moonlit Stag", ac: 12, fly: 30, climb: 0 };
    const block = withStats(stag().block, {
      ...stats,
      scores: { ...stats.scores, dexterity: 12 },
    });
    expect(block).toMatchObject({ name: "Moonlit Stag", ac: 12, walkSpeed: 50 });
    expect(block.speed).toBe("50 ft., Fly 30 ft.");
    expect(block.scores.dexterity).toBe(12);
    expect(block.summary).toBe("Large Beast, Unaligned · CR 1/4");
  });

  it("R4: the stats read back from a block, speeds by mode", () => {
    const block = withStats(elk, { ...statsOf(elk), swim: 20, climb: 10 });
    expect(statsOf(block)).toMatchObject({ walk: 50, swim: 20, climb: 10, fly: 0 });
  });
});

describe("Wild Shape limits", () => {
  const isolde = { name: "Isolde", level: 3 };

  it("R4: a fly speed before level 8 warns, naming the Druid", () => {
    const flying = stag({ block: withStats(elk, { ...statsOf(elk), fly: 30 }) });
    expect(limitWarnings(flying, isolde)).toEqual([
      "Druids can only fly in Wild Shape from level 8. Isolde is level 3.",
    ]);
    expect(limitWarnings(flying, { name: "Corin", level: 8 })).toEqual([]);
  });

  it("R4: a CR above the Druid's Beast Shapes cap warns", () => {
    const big = stag({ block: withStats(elk, { ...statsOf(elk), cr: "1" }) });
    expect(limitWarnings(big, isolde)).toEqual([
      "Isolde can take forms up to CR 1/4 at level 3.",
    ]);
  });

  it("R4: an ultimate form has no Wild Shape limits (decision 0063)", () => {
    const wyrm = stag({
      kind: "ultimate",
      block: withStats(elk, { ...statsOf(elk), cr: "2", fly: 60 }),
    });
    expect(limitWarnings(wyrm, isolde)).toEqual([]);
  });
});

describe("campaign data", () => {
  it("R4: saving adds a form, or replaces it by id", () => {
    const once = upsertForm(readCampaignForms(undefined), stag());
    const twice = upsertForm(once, stag({ granted: ["isolde", "corin"] }));
    expect(twice.forms).toHaveLength(1);
    expect(twice.forms[0].granted).toEqual(["isolde", "corin"]);
  });

  it("R4: a preset is hidden, and shown again", () => {
    const hidden = toggleHidden(readCampaignForms({}), "owlbear");
    expect(hidden.hidden).toEqual(["owlbear"]);
    expect(toggleHidden(hidden, "owlbear").hidden).toEqual([]);
  });

  it("R4: unreadable forms are dropped, not trusted", () => {
    const data = readCampaignForms({
      forms: [stag(), { id: "x", kind: "giant", block: {} }, null],
      hidden: ["owlbear", 3],
    });
    expect(data.forms.map((f) => f.id)).toEqual(["stag"]);
    expect(data.hidden).toEqual(["owlbear"]);
  });

  it("R4: core gets each form by key, kind and who has it", () => {
    const forms = toAddOnForms(upsertForm(readCampaignForms({}), stag()));
    expect(forms).toEqual([
      { key: "custom:stag", block: stag().block, kind: "form", granted: ["isolde"] },
    ]);
  });
});
