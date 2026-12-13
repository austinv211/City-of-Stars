/**
 * Hand-written choices layered on the SRD class bootstrap (decision 0003).
 * Each entry cites the SRD feature it models; srd-classes.mjs already covers
 * what the class tables imply (cantrips, prepared spells, ASIs, Epic Boon,
 * Weapon Mastery counts), so only feature-specific picks live here.
 */

const ALL_LISTS = [
  "bard",
  "cleric",
  "druid",
  "paladin",
  "ranger",
  "sorcerer",
  "warlock",
  "wizard",
];

const choice = (id, choose, count, label, level, from, extra = {}) => ({
  type: "choice",
  id,
  choose,
  count,
  label,
  ...(level > 1 && { level }),
  from,
  ...extra,
});
const options = (id, label, level, opts, extra = {}) => ({
  type: "choice",
  id,
  choose: "option",
  count: 1,
  label,
  ...(level > 1 && { level }),
  options: opts,
  ...extra,
});
const spell = (value, level) => ({
  type: "spell",
  value,
  alwaysPrepared: true,
  ...(level > 1 && { level }),
});
/** An effect grant (decision 0019). */
const effect = (value, fields = {}, level = 1) => ({
  type: "effect",
  value,
  ...fields,
  ...(level > 1 && { level }),
});
/** Once-per-turn extra weapon damage that grows at a later level. */
const rider = (die, damageType, upgradeLevel) => [
  effect("attack-rider", { die: `1${die}`, damageType }),
  effect("attack-rider", { die: `2${die}`, damageType }, upgradeLevel),
];
/** Pick one of your damaging Warlock cantrips for an invocation to work on. */
const warlockCantrip = (filters = {}) =>
  choice("cantrip", "spell-target", 1, "Warlock cantrip", 1, {
    knownSpells: { under: "class:warlock", level: 0, damage: true, ...filters },
  });
const ability = (value, amount, level) => ({ type: "ability", value, amount, level });
const speedBonus = (amount, level) => ({
  type: "speed",
  value: "walk-bonus",
  amount,
  ...(level > 1 && { level }),
});
const expertise = (id, count, level) =>
  choice(id, "expertise", count, "Expertise", level, { proficientSkills: true });
const cantrips = (id, list, count, label) =>
  choice(id, "spell", count, label, 1, { spells: { list, level: 0 } });

/** Paladin/Ranger Fighting Style: a Fighting Style feat, or two cantrips instead. */
const fightingStyleOrCantrips = (level, alternative, list) =>
  options("fighting-style", "Fighting Style", level, [
    {
      key: "feat",
      name: "Fighting Style feat",
      summary: "Take a Fighting Style feat, such as Defense or Dueling.",
      grants: [
        choice("feat", "feat", 1, "Fighting Style feat", 1, {
          feats: { category: "fighting-style" },
        }),
      ],
    },
    {
      key: alternative.key,
      name: alternative.name,
      summary: `Two ${list} cantrips that count as class spells for you.`,
      grants: [cantrips("cantrips", list, 2, `${alternative.name} cantrips`)],
    },
  ]);

/** Sorcerer Metamagic and Warlock invocations come from the SRD option lists. */
const optionList = (blocks) =>
  blocks.map((b) => ({
    key: b.slug,
    name: b.name,
    summary: b.text,
    ...(b.repeatable && { repeatable: true }),
    ...((b.level > 1 || b.requires.length > 0) && {
      prerequisite: {
        ...(b.level > 1 && { level: b.level }),
        ...(b.requires.length > 0 && { options: b.requires }),
      },
    }),
    grants: INVOCATION_GRANTS[b.slug] ?? [],
  }));

/** Invocations that hand out spells or feats of their own. */
const INVOCATION_GRANTS = {
  "pact-of-the-chain": [spell("find-familiar")],
  "pact-of-the-tome": [
    choice("tome-cantrips", "spell", 3, "Book of Shadows cantrips", 1, {
      spells: { list: ALL_LISTS, level: 0 },
    }),
    choice("tome-rituals", "spell", 2, "Book of Shadows rituals", 1, {
      spells: { list: ALL_LISTS, level: 1, ritual: true },
    }),
  ],
  "lessons-of-the-first-ones": [
    choice("feat", "feat", 1, "Origin feat", 1, { feats: { category: "origin" } }),
  ],
  "mask-of-many-faces": [spell("disguise-self")],
  "misty-visions": [spell("silent-image")],
  "armor-of-shadows": [spell("mage-armor")],
  "fiendish-vigor": [spell("false-life")],
  "otherworldly-leap": [spell("jump")],
  "ascendant-step": [spell("levitate")],
  "master-of-myriad-forms": [spell("alter-self")],
  "one-with-shadows": [spell("invisibility")],
  "visions-of-distant-realms": [spell("arcane-eye")],
  "whispers-of-the-grave": [spell("speak-with-dead")],
  "gift-of-the-depths": [
    spell("water-breathing"),
    effect("speed-as-walk", { mode: "swim" }),
  ],
  "agonizing-blast": [
    warlockCantrip(),
    effect("spell-damage", { ability: "charisma", spellsFrom: "cantrip" }),
  ],
  "eldritch-spear": [
    warlockCantrip(),
    effect("spell-range", { amount: 30, per: "level", spellsFrom: "cantrip" }),
  ],
  "repelling-blast": [warlockCantrip({ attackRoll: true })],
  // The pact weapon is the inventory weapon the player marks (decision 0021);
  // "pact" is the tag the sheet gives it.
  "pact-of-the-blade": [
    effect("pact-weapon", {
      ability: "charisma",
      damageType: "Necrotic, Psychic or Radiant",
    }),
  ],
  lifedrinker: [
    effect("attack-rider", {
      die: "1d6",
      damageType: "Necrotic, Psychic or Radiant",
      weapons: ["pact"],
    }),
  ],
  "thirsting-blade": [effect("extra-attack", { weapons: ["pact"] })],
  "devils-sight": [{ type: "sense", value: "devils-sight", amount: 120 }],
  "witch-sight": [{ type: "sense", value: "truesight", amount: 30 }],
};

export const CLASS_OVERLAY = {
  barbarian: {
    summary: "A fierce warrior of primal rage.",
    masteryTags: ["simple-melee", "martial-melee"],
    grants: () => [
      // Primal Knowledge (L3): one more skill from the Barbarian list.
      choice("primal-knowledge", "skill", 1, "Primal Knowledge", 3, {
        list: [
          "animal-handling",
          "athletics",
          "intimidation",
          "nature",
          "perception",
          "survival",
        ],
      }),
      speedBonus(10, 5), // Fast Movement
      ability("strength", 4, 20),
      ability("constitution", 4, 20), // Primal Champion
    ],
  },
  bard: {
    summary: "An inspiring performer of music, dance and magic.",
    progression: "full",
    masteryTags: [],
    // Magical Secrets (L10): later picks may come from these lists too.
    magicalSecrets: { level: 10, lists: ["bard", "cleric", "druid", "wizard"] },
    grants: () => [
      expertise("expertise-2", 2, 2),
      expertise("expertise-9", 2, 9),
      spell("power-word-heal", 20),
      spell("power-word-kill", 20), // Words of Creation
    ],
  },
  cleric: {
    summary: "A miraculous priest of divine power.",
    progression: "full",
    masteryTags: [],
    grants: () => [
      options("divine-order", "Divine Order", 1, [
        {
          key: "protector",
          name: "Protector",
          summary: "Martial weapons and Heavy armor training.",
          grants: [
            { type: "weapon", value: "martial" },
            { type: "armor", value: "heavy" },
          ],
        },
        {
          key: "thaumaturge",
          name: "Thaumaturge",
          summary:
            "One extra Cleric cantrip; add your Wisdom modifier (min +1) to Arcana and Religion checks.",
          grants: [
            cantrips("cantrip", "cleric", 1, "Thaumaturge cantrip"),
            effect("check", {
              ability: "wisdom",
              skills: ["arcana", "religion"],
              min: 1,
            }),
          ],
        },
      ]),
      options("blessed-strikes", "Blessed Strikes", 7, [
        {
          key: "divine-strike",
          name: "Divine Strike",
          summary:
            "Once per turn, a weapon hit deals an extra 1d8 Necrotic or Radiant (2d8 at level 14).",
          grants: rider("d8", "Necrotic or Radiant", 14),
        },
        {
          key: "potent-spellcasting",
          name: "Potent Spellcasting",
          summary: "Add your Wisdom modifier to the damage of your Cleric cantrips.",
          grants: [
            effect("spell-damage", { ability: "wisdom", classCantrips: "cleric" }),
          ],
        },
      ]),
    ],
  },
  druid: {
    summary: "A priest of the Old Faith, wielding the powers of nature.",
    progression: "full",
    masteryTags: [],
    grants: () => [
      { type: "language", value: "druidic" },
      spell("speak-with-animals"), // Druidic
      // Wild Shape's known forms, by the Beast Shapes table (decision 0020).
      ...[
        [2, 4],
        [4, 2],
        [8, 2],
      ].map(([level, count]) =>
        choice(
          `wild-shape-forms-${String(level)}`,
          "beast-form",
          count,
          "Wild Shape forms",
          level,
          { wildShapeForms: true },
          { feature: "Wild Shape", group: "wild-shape-forms" },
        ),
      ),
      options("primal-order", "Primal Order", 1, [
        {
          key: "magician",
          name: "Magician",
          summary:
            "One extra Druid cantrip; add your Wisdom modifier (min +1) to Arcana and Nature checks.",
          grants: [
            cantrips("cantrip", "druid", 1, "Magician cantrip"),
            effect("check", {
              ability: "wisdom",
              skills: ["arcana", "nature"],
              min: 1,
            }),
          ],
        },
        {
          key: "warden",
          name: "Warden",
          summary: "Martial weapons and Medium armor training.",
          grants: [
            { type: "weapon", value: "martial" },
            { type: "armor", value: "medium" },
          ],
        },
      ]),
      options("elemental-fury", "Elemental Fury", 7, [
        {
          key: "potent-spellcasting",
          name: "Potent Spellcasting",
          summary: "Add your Wisdom modifier to the damage of your Druid cantrips.",
          grants: [
            effect("spell-damage", { ability: "wisdom", classCantrips: "druid" }),
          ],
        },
        {
          key: "primal-strike",
          name: "Primal Strike",
          summary:
            "Once per turn, an attack hit deals an extra 1d8 Cold, Fire, Lightning or Thunder (2d8 at level 15).",
          grants: rider("d8", "Cold, Fire, Lightning or Thunder", 15),
        },
      ]),
    ],
  },
  fighter: {
    summary: "A master of all arms and armor.",
    masteryTags: ["simple", "martial"],
    grants: () => [
      choice("fighting-style", "feat", 1, "Fighting Style", 1, {
        feats: { category: "fighting-style" },
      }),
    ],
  },
  monk: {
    summary: "A martial artist who channels focused energy.",
    masteryTags: [],
    grants: () => [
      // Unarmored Movement: +10 ft at 2, rising to +30 ft at 18.
      speedBonus(10, 2),
      speedBonus(5, 6),
      speedBonus(5, 10),
      speedBonus(5, 14),
      speedBonus(5, 18),
      ...["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"]
        .filter((a) => a !== "strength" && a !== "dexterity")
        .map((value) => ({ type: "save", value, level: 14 })), // Disciplined Survivor
      ability("dexterity", 4, 20),
      ability("wisdom", 4, 20), // Body and Mind
    ],
  },
  paladin: {
    summary: "A devout warrior bound to a sacred oath.",
    progression: "half",
    masteryTags: ["simple", "martial"],
    grants: () => [
      fightingStyleOrCantrips(
        2,
        { key: "blessed-warrior", name: "Blessed Warrior" },
        "cleric",
      ),
      spell("divine-smite", 2), // Paladin's Smite
      spell("find-steed", 5), // Faithful Steed
    ],
  },
  ranger: {
    summary: "A wandering warrior imbued with primal magic.",
    progression: "half",
    masteryTags: ["simple", "martial"],
    grants: () => [
      spell("hunters-mark"), // Favored Enemy
      expertise("deft-explorer", 1, 2),
      choice("deft-explorer-languages", "language", 2, "Deft Explorer languages", 2, {
        languages: "any",
      }),
      fightingStyleOrCantrips(
        2,
        { key: "druidic-warrior", name: "Druidic Warrior" },
        "druid",
      ),
      speedBonus(10, 6), // Roving
      expertise("expertise-9", 2, 9),
    ],
  },
  rogue: {
    summary: "A dexterous expert in stealth and subterfuge.",
    masteryTags: ["simple", "martial-finesse", "martial-light"],
    grants: () => [
      expertise("expertise-1", 2, 1),
      expertise("expertise-6", 2, 6),
      { type: "language", value: "thieves-cant" },
      choice(
        "thieves-cant-language",
        "language",
        1,
        "Thieves' Cant extra language",
        1,
        { languages: "any" },
      ),
      { type: "save", value: "wisdom", level: 15 },
      { type: "save", value: "charisma", level: 15 }, // Slippery Mind
    ],
  },
  sorcerer: {
    summary: "A dazzling mage filled with innate magic.",
    progression: "full",
    masteryTags: [],
    grants: ({ metamagic }) =>
      [2, 10, 17].map((level) => ({
        type: "choice",
        id: `metamagic-${String(level)}`,
        choose: "option",
        count: 2,
        label: "Metamagic",
        level,
        group: "metamagic",
        options: optionList(metamagic),
        replaceable: true,
      })),
  },
  warlock: {
    summary: "An occultist empowered by an otherworldly pact.",
    progression: "pact",
    masteryTags: [],
    grants: ({ invocations, invocationCounts }) => [
      ...invocationCounts.flatMap(({ level, count }) =>
        Array.from({ length: count }, (_, i) => ({
          type: "choice",
          id: `invocation-${String(level)}-${String(i + 1)}`,
          choose: "option",
          count: 1,
          label: "Eldritch Invocation",
          ...(level > 1 && { level }),
          group: "invocation",
          options: optionList(invocations),
          replaceable: true,
        })),
      ),
      spell("contact-other-plane", 9), // Contact Patron
      ...[
        [11, 6],
        [13, 7],
        [15, 8],
        [17, 9],
      ].map(([level, spellLevel]) =>
        choice(
          `mystic-arcanum-${String(spellLevel)}`,
          "spell",
          1,
          `Mystic Arcanum (level ${String(spellLevel)})`,
          level,
          { spells: { list: "warlock", level: spellLevel } },
        ),
      ),
    ],
  },
  wizard: {
    summary: "A scholarly magic-user of arcane power.",
    progression: "full",
    masteryTags: [],
    // Spellbook: six level 1 spells, then two more every Wizard level.
    spellbook: Array.from({ length: 20 }, (_, i) => String(6 + 2 * i)),
    grants: () => [
      choice("scholar", "expertise", 1, "Scholar", 2, {
        list: ["arcana", "history", "investigation", "medicine", "nature", "religion"],
      }),
      choice("spell-mastery-1", "spell", 1, "Spell Mastery (level 1)", 18, {
        spells: { list: "wizard", level: 1 },
      }),
      choice("spell-mastery-2", "spell", 1, "Spell Mastery (level 2)", 18, {
        spells: { list: "wizard", level: 2 },
      }),
      choice("signature-spells", "spell", 2, "Signature Spells", 20, {
        spells: { list: "wizard", level: 3 },
      }),
    ],
  },
};

const lands = {
  arid: [
    ["blur", "burning-hands", "fire-bolt"],
    ["fireball"],
    ["blight"],
    ["wall-of-stone"],
    "fire",
  ],
  polar: [
    ["fog-cloud", "hold-person", "ray-of-frost"],
    ["sleet-storm"],
    ["ice-storm"],
    ["cone-of-cold"],
    "cold",
  ],
  temperate: [
    ["misty-step", "shocking-grasp", "sleep"],
    ["lightning-bolt"],
    ["freedom-of-movement"],
    ["tree-stride"],
    "lightning",
  ],
  tropical: [
    ["acid-splash", "ray-of-sickness", "web"],
    ["stinking-cloud"],
    ["polymorph"],
    ["insect-plague"],
    "poison",
  ],
};

export const SUBCLASS_OVERLAY = {
  "college-of-lore": [
    choice("bonus-proficiencies", "skill", 3, "Bonus Proficiencies", 3, {
      skills: "any",
    }),
    choice(
      "magical-discoveries",
      "spell",
      2,
      "Magical Discoveries",
      6,
      { spells: { list: ["cleric", "druid", "wizard"], maxLevel: 3 } },
      { replaceable: true },
    ),
  ],
  "circle-of-the-land": [
    options(
      "land",
      "Circle of the Land",
      3,
      Object.entries(lands).map(([key, [l3, l5, l7, l9, resistance]]) => ({
        key,
        name: key[0].toUpperCase() + key.slice(1),
        summary: `Circle spells for ${key} land, and at level 10 Resistance to ${resistance[0].toUpperCase() + resistance.slice(1)} damage. You can change land on a Long Rest.`,
        grants: [
          ...l3.map((s) => spell(s, 3)),
          ...l5.map((s) => spell(s, 5)),
          ...l7.map((s) => spell(s, 7)),
          ...l9.map((s) => spell(s, 9)),
          { type: "resistance", value: resistance, level: 10 },
        ],
      })),
      { replaceable: true },
    ),
  ],
  champion: [
    choice("additional-fighting-style", "feat", 1, "Additional Fighting Style", 7, {
      feats: { category: "fighting-style" },
    }),
  ],
  hunter: [
    options(
      "hunters-prey",
      "Hunter's Prey",
      3,
      [
        {
          key: "colossus-slayer",
          name: "Colossus Slayer",
          summary:
            "Once per turn, a weapon hit deals an extra 1d8 damage to a creature missing any Hit Points.",
          grants: [
            effect("attack-rider", { die: "1d8", damageType: "vs. a wounded target" }),
          ],
        },
        {
          key: "horde-breaker",
          name: "Horde Breaker",
          summary:
            "Once per turn, make another weapon attack against a different creature within 5 ft of your target.",
          grants: [],
        },
      ],
      { replaceable: true },
    ),
    options(
      "defensive-tactics",
      "Defensive Tactics",
      7,
      [
        {
          key: "escape-the-horde",
          name: "Escape the Horde",
          summary: "Opportunity Attacks against you have Disadvantage.",
          grants: [],
        },
        {
          key: "multiattack-defense",
          name: "Multiattack Defense",
          summary:
            "After a creature hits you, its other attacks against you this turn have Disadvantage.",
          grants: [],
        },
      ],
      { replaceable: true },
    ),
  ],
  "draconic-sorcery": [
    { type: "hp-per-level", value: "draconic-resilience", amount: 1, level: 3 },
    options(
      "elemental-affinity",
      "Elemental Affinity",
      6,
      ["acid", "cold", "fire", "lightning", "poison"].map((t) => ({
        key: t,
        name: t[0].toUpperCase() + t.slice(1),
        summary: `Resistance to ${t[0].toUpperCase() + t.slice(1)} damage, and add your Charisma modifier to one damage roll of spells that deal ${t[0].toUpperCase() + t.slice(1)} damage.`,
        grants: [
          { type: "resistance", value: t },
          effect("spell-damage", { ability: "charisma", damageType: t }),
        ],
      })),
    ),
  ],
  evoker: [
    choice("evocation-savant", "spell", 2, "Evocation Savant", 3, {
      spells: { list: "wizard", minLevel: 1, maxLevel: 2, school: ["evocation"] },
    }),
    ...[
      [5, 3],
      [7, 4],
      [9, 5],
      [11, 6],
      [13, 7],
      [15, 8],
      [17, 9],
    ].map(([level, maxLevel]) =>
      choice(
        `evocation-savant-${String(level)}`,
        "spell",
        1,
        "Evocation Savant",
        level,
        { spells: { list: "wizard", minLevel: 1, maxLevel, school: ["evocation"] } },
      ),
    ),
  ],
};
