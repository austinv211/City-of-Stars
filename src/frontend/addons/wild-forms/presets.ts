import { HYBRID_PREFIX } from "@/addons/sdk";

/**
 * Wild Forms' ultimate presets (decisions 0059, 0061). Stat blocks come from
 * the ruleset; only which one, and a hybrid's limbs, live here.
 */
export type PresetId = "young-dragon" | "giant-spider" | "owlbear";

export interface Preset {
  id: PresetId;
  name: string;
  /** A full form takes a stat block; a hybrid keeps the character's own. */
  kind: "full" | "hybrid";
  /** A line on what the preset is, under its name in the panel. */
  blurb: string;
}

export const PRESETS: readonly Preset[] = [
  {
    id: "young-dragon",
    name: "Young dragon",
    kind: "full",
    blurb: "A green dragon: a wyrmling, grown young at Druid level 11.",
  },
  {
    id: "giant-spider",
    name: "Giant spider hybrid",
    kind: "hybrid",
    blurb: "Keeps your own numbers and adds a spider's climb, bite and web.",
  },
  {
    id: "owlbear",
    name: "Owlbear",
    kind: "full",
    blurb: "A great feathered bear: claws, beak and a lot of hit points.",
  },
];

/** Ultimate forms' gold (decision 0059). */
export const GOLD = "oklch(0.82 0.14 85)";

/** The Druid level the young dragon grows at (decision 0059). */
const DRAGON_GROWS_AT = 11;

/** The form a preset applies at a Druid level: a monster key or a hybrid key. */
export function presetForm(id: PresetId, level: number): string {
  if (id === "young-dragon") {
    return level >= DRAGON_GROWS_AT ? "young-green-dragon" : "green-dragon-wyrmling";
  }
  if (id === "giant-spider") return `${HYBRID_PREFIX}giant-spider`;
  return id;
}

/** The preset a stored form came from, at any level, if any. */
export function presetOf(form: string): Preset | null {
  return (
    PRESETS.find((p) =>
      [presetForm(p.id, 1), presetForm(p.id, DRAGON_GROWS_AT)].includes(form),
    ) ?? null
  );
}

export interface HybridLimbs {
  climb: number;
  traits: { name: string; text: string }[];
  bite: { toHit: number; damage: string };
  web: { dc: number; recharge: string };
}

const signed = (n: number) => (n < 0 ? String(n) : `+${String(n)}`);

/**
 * What the giant spider's limbs add, worked out from the character
 * (decision 0061): Wisdom and proficiency drive the bite and the web.
 */
export function hybridLimbs(c: {
  walkSpeed: number;
  wisdomMod: number;
  proficiency: number;
}): HybridLimbs {
  return {
    climb: c.walkSpeed,
    traits: [
      {
        name: "Spider Climb",
        text: "You climb difficult surfaces, ceilings too, without an ability check.",
      },
      {
        name: "Web Walker",
        text: "Webs don't slow you, and you know where anything touching your web is.",
      },
    ],
    bite: {
      toHit: c.wisdomMod + c.proficiency,
      damage: `1d8${signed(c.wisdomMod)} piercing plus 2d6 poison`,
    },
    web: { dc: 8 + c.proficiency + c.wisdomMod, recharge: "5–6" },
  };
}
