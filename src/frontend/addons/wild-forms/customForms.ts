import {
  beastShapes,
  crValue,
  formSpeeds,
  type AddOnForm,
  type MonsterContent,
} from "@/addons/sdk";

/**
 * Campaign forms (plan R4; decisions 0062–0064): whole stat blocks the DM
 * makes, from an SRD Beast or from scratch, and grants to Druids. Stored in
 * Wild Forms' campaign data with the presets the DM hid.
 */

export const CUSTOM_PREFIX = "custom:";

export interface CustomForm {
  id: string;
  /** An ordinary Wild Shape form, or an ultimate full form (decision 0063). */
  kind: "form" | "ultimate";
  /** The SRD Beast it started from, or null when made from scratch. */
  from: string | null;
  block: MonsterContent;
  /** Character ids: known at once, or for an ultimate form, unlocked. */
  granted: string[];
}

export interface CampaignForms {
  forms: CustomForm[];
  /** Preset ids the DM hid from the campaign. */
  hidden: string[];
}

/** The numbers the editor changes. */
export interface FormStats {
  name: string;
  size: string;
  cr: string;
  ac: number;
  hp: number;
  scores: MonsterContent["scores"];
  walk: number;
  climb: number;
  swim: number;
  fly: number;
}

const keyOf = (id: string) => `${CUSTOM_PREFIX}${id}`;

/** A form starting from an SRD Beast's stat block. */
export function formFrom(id: string, beast: MonsterContent): CustomForm {
  return {
    id,
    kind: "form",
    from: beast.key,
    block: { ...beast, key: keyOf(id) },
    granted: [],
  };
}

/** A form from scratch: a plain Medium Beast for the DM to fill in. */
export function blankForm(id: string): CustomForm {
  const ten = 10;
  return {
    id,
    kind: "form",
    from: null,
    granted: [],
    block: {
      kind: "monster",
      key: keyOf(id),
      name: "New form",
      summary: "Medium Beast, Unaligned · CR 0",
      source: { book: "Campaign", urls: [], confidence: "single" },
      size: "Medium",
      type: "Beast",
      alignment: "Unaligned",
      ac: ten,
      initiative: 0,
      hp: ten,
      speed: "30 ft.",
      walkSpeed: 30,
      scores: {
        strength: ten,
        dexterity: ten,
        constitution: ten,
        intelligence: 2,
        wisdom: ten,
        charisma: 6,
      },
      senses: "Passive Perception 10",
      languages: "None",
      cr: "0",
      xp: 0,
      resistances: [],
      vulnerabilities: [],
      damageImmunities: [],
      conditionImmunities: [],
      traits: [],
      actions: [],
      bonusActions: [],
      reactions: [],
      legendaryActions: [],
    },
  };
}

/** A block's editable numbers, speeds by mode. */
export function statsOf(block: MonsterContent): FormStats {
  const speeds = formSpeeds(block);
  return {
    name: block.name,
    size: block.size,
    cr: block.cr,
    ac: block.ac,
    hp: block.hp,
    scores: block.scores,
    walk: block.walkSpeed,
    climb: speeds.climb ?? 0,
    swim: speeds.swim ?? 0,
    fly: speeds.fly ?? 0,
  };
}

/** "50 ft., Climb 30 ft., Fly 30 ft.": the block's own way of writing it. */
function speedLine(s: FormStats, burrow: number): string {
  const modes: [string, number][] = [
    ["Burrow", burrow],
    ["Climb", s.climb],
    ["Fly", s.fly],
    ["Swim", s.swim],
  ];
  return [
    `${String(s.walk)} ft.`,
    ...modes.filter(([, ft]) => ft > 0).map(([m, ft]) => `${m} ${String(ft)} ft.`),
  ].join(", ");
}

/** The block with the editor's numbers; the speed line and summary follow. */
export function withStats(block: MonsterContent, s: FormStats): MonsterContent {
  return {
    ...block,
    name: s.name,
    size: s.size,
    cr: s.cr,
    ac: s.ac,
    hp: s.hp,
    scores: s.scores,
    walkSpeed: s.walk,
    speed: speedLine(s, formSpeeds(block).burrow ?? 0),
    summary: `${s.size} ${block.type}, ${block.alignment} · CR ${s.cr}`,
  };
}

const crText = (cr: number) => (cr >= 1 ? String(cr) : `1/${String(1 / cr)}`);

/**
 * Why a granted Druid couldn't take this form by Wild Shape's rules. The
 * DM may save it anyway (decision 0062); an ultimate form has no limits.
 */
export function limitWarnings(
  form: Pick<CustomForm, "kind" | "block">,
  druid: { name: string; level: number },
): string[] {
  if (form.kind === "ultimate") return [];
  const { maxCr, fly } = beastShapes(druid.level);
  const level = String(druid.level);
  const out: string[] = [];
  if (crValue(form.block.cr) > maxCr)
    out.push(
      `${druid.name} can take forms up to CR ${crText(maxCr)} at level ${level}.`,
    );
  if (!fly && (formSpeeds(form.block).fly ?? 0) > 0)
    out.push(
      `Druids can only fly in Wild Shape from level 8. ${druid.name} is level ${level}.`,
    );
  return out;
}

const isRecord = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null;

function isCustomForm(x: unknown): x is CustomForm {
  if (!isRecord(x) || !isRecord(x.block)) return false;
  return (
    typeof x.id === "string" &&
    (x.kind === "form" || x.kind === "ultimate") &&
    (x.from === null || typeof x.from === "string") &&
    Array.isArray(x.granted) &&
    typeof x.block.name === "string" &&
    typeof x.block.ac === "number" &&
    isRecord(x.block.scores)
  );
}

/** The stored data, keeping only what reads as forms and preset ids. */
export function readCampaignForms(data: unknown): CampaignForms {
  const d = isRecord(data) ? data : {};
  return {
    forms: Array.isArray(d.forms) ? d.forms.filter(isCustomForm) : [],
    hidden: Array.isArray(d.hidden)
      ? d.hidden.filter((h): h is string => typeof h === "string")
      : [],
  };
}

/** Adds the form, or replaces the one with its id. */
export function upsertForm(data: CampaignForms, form: CustomForm): CampaignForms {
  const has = data.forms.some((f) => f.id === form.id);
  return {
    ...data,
    forms: has
      ? data.forms.map((f) => (f.id === form.id ? form : f))
      : [...data.forms, form],
  };
}

/**
 * Takes a form out of the campaign. A character in it still shows it until
 * they return to normal (decision 0064).
 */
export function removeForm(data: CampaignForms, id: string): CampaignForms {
  return { ...data, forms: data.forms.filter((f) => f.id !== id) };
}

/** Hides a preset from the campaign, or shows it again. */
export function toggleHidden(data: CampaignForms, presetId: string): CampaignForms {
  const hidden = data.hidden.includes(presetId)
    ? data.hidden.filter((h) => h !== presetId)
    : [...data.hidden, presetId];
  return { ...data, hidden };
}

/** The forms as core reads them (decision 0064). */
export function toAddOnForms(data: CampaignForms): AddOnForm[] {
  return data.forms.map((f) => ({
    key: f.block.key,
    block: f.block,
    kind: f.kind,
    granted: f.granted,
  }));
}

/** The key whose creature group a form shows: a custom form's Beast. */
export function iconKeyOf(data: CampaignForms, key: string): string {
  const form = data.forms.find((f) => f.block.key === key);
  return form ? (form.from ?? key) : key;
}
