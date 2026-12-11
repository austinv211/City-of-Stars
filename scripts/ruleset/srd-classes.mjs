/**
 * Class and SRD subclass bootstrap (decision 0002). Everything here is read
 * from the SRD class chapter: core traits, the class table, feature text, and
 * the spell/feat picks the table implies. Choices the table can't express
 * (expertise, Divine Order, invocations…) come from class-overlay.mjs.
 */
import { CLASS_OVERLAY, SUBCLASS_OVERLAY } from "./class-overlay.mjs";

const ABILITIES = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
];

const stripTags = (s) =>
  s
    .replace(/<[^>]*>/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();

/** HTML tables become "a | b" lines so feature text stays readable. */
function plainText(md) {
  return md
    .replace(
      /<tr>([\s\S]*?)<\/tr>/g,
      (_, row) =>
        [...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)]
          .map((m) => stripTags(m[1]))
          .join(" | ") + "\n",
    )
    .replace(/<[^>]*>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function tableRows(html) {
  return html
    .split(/<tr>/)
    .slice(1)
    .map((r) =>
      [...r.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((m) => stripTags(m[1])),
    );
}

/** `#### Level N: Name` sections → { level, name, text }. */
function features(section) {
  return [
    ...section.matchAll(/\n#### Level (\d+): ([^\n]+)\n([\s\S]*?)(?=\n#{2,4} |$)/g),
  ].map((m) => ({
    level: Number(m[1]),
    name: m[2].trim(),
    text: plainText(m[3]),
    raw: m[3],
  }));
}

function coreTraits(section) {
  const table = section.slice(
    section.indexOf("**Core"),
    section.indexOf("### Becoming"),
  );
  return Object.fromEntries(tableRows(table).map(([k, v]) => [k, v]));
}

const sentenceList = (s) =>
  s
    .replace(/^Choose \w+: /, "")
    .replace(/, or /g, ", ")
    .replace(/ or /g, ", ")
    .split(/, /)
    .map((x) => x.trim())
    .filter(Boolean);

function savesOf(text) {
  return ABILITIES.filter((a) => text.toLowerCase().includes(a));
}

function skillGrants(text, slug) {
  if (/^Choose any (\d+) skills/.test(text)) {
    const count = Number(/any (\d+)/.exec(text)[1]);
    return [
      {
        type: "choice",
        id: "skills",
        choose: "skill",
        count,
        label: "Skills",
        from: { skills: "any" },
      },
    ];
  }
  const count = Number(/Choose (\d+)/.exec(text)[1]);
  return [
    {
      type: "choice",
      id: "skills",
      choose: "skill",
      count,
      label: "Skills",
      from: { list: sentenceList(text).map(slug) },
    },
  ];
}

function weaponGrants(text) {
  const values = ["simple"];
  if (/^Simple and Martial weapons$/.test(text)) values.push("martial");
  else if (/Finesse or Light property/.test(text))
    values.push("martial-finesse", "martial-light");
  else if (/Light property/.test(text)) values.push("martial-light");
  return values.map((value) => ({ type: "weapon", value }));
}

function armorGrants(text) {
  if (text === "None") return [];
  const values = ["light", "medium", "heavy"].filter((a) =>
    text.toLowerCase().includes(a),
  );
  if (/Shields/.test(text)) values.push("shield");
  return values.map((value) => ({ type: "armor", value }));
}

function toolGrants(text, slug, toolsByCategory) {
  if (!text) return [];
  const many = /^Choose (\d+) Musical Instruments/.exec(text);
  if (many)
    return [
      {
        type: "choice",
        id: "tools",
        choose: "tool",
        count: Number(many[1]),
        label: "Musical Instruments",
        from: { tools: { category: "musical" } },
      },
    ];
  if (/^Choose one type of Artisan's Tools or Musical Instrument/.test(text))
    return [
      {
        type: "choice",
        id: "tools",
        choose: "tool",
        count: 1,
        label: "Artisan's Tools or Musical Instrument",
        from: { list: [...toolsByCategory.artisan, ...toolsByCategory.musical] },
      },
    ];
  return [{ type: "tool", value: slug(text) }];
}

const singular = (name, count) => (count > 1 ? name.replace(/s$/, "") : name);

/** "(A) Greataxe, 4 Handaxes, Explorer's Pack, and 15 GP; or (B) 75 GP" → option grants. */
function equipmentChoice(text) {
  const options = [...text.matchAll(/\(([A-C])\) ([^;]+)/g)].map(([, letter, body]) => {
    const parts = body
      .replace(/^or /, "")
      .split(/, (?:and )?/)
      .map((p) => p.replace(/^and /, "").trim());
    const grants = parts.map((part) => {
      const gp = /^(\d+) GP$/.exec(part);
      if (gp) return { type: "equipment", value: "gp", amount: Number(gp[1]) };
      const counted = /^(\d+) (.+)$/.exec(part);
      return counted
        ? {
            type: "equipment",
            value: singular(counted[2], Number(counted[1])),
            amount: Number(counted[1]),
          }
        : { type: "equipment", value: part, amount: 1 };
    });
    return {
      key: letter.toLowerCase(),
      name: `Option ${letter}`,
      summary: body.trim(),
      grants,
    };
  });
  return {
    type: "choice",
    id: "equipment",
    choose: "option",
    count: 1,
    label: "Starting equipment",
    options,
  };
}

/** Class table columns by header, one value per level 1–20. */
function classTable(section, name) {
  const start = section.indexOf("<table", section.indexOf(`**${name} Features**`));
  const html = section.slice(start, section.indexOf("</table>", start));
  const [head, ...rest] = tableRows(html);
  const rows = rest.filter((r) => r.length > 1 && /^\d+$/.test(r[0]));
  const slotStart = head.findIndex((h) => /Spell Slots per Spell Level/.test(h));
  const columns = {};
  head.forEach((h, i) => {
    if (slotStart !== -1 && i >= slotStart) return;
    columns[h] = rows.map((r) => r[i]);
  });
  // Slot headers are a second row (1…9); their cells follow the named columns.
  const slotCells = slotStart === -1 ? null : rows.map((r) => r.slice(slotStart));
  return { columns, slotCells, rows };
}

const num = (v) =>
  v === undefined || v === "—" ? 0 : Number(v.replace(/[^\d]/g, "")) || 0;

function highestSlot(table, level) {
  if (table.columns["Slot Level"]) return num(table.columns["Slot Level"][level - 1]);
  const cells = table.slotCells?.[level - 1] ?? [];
  return cells.filter((c) => num(c) > 0).length;
}

/** A choice at every level where a column's count goes up. */
function increments(values, make) {
  const grants = [];
  let previous = 0;
  values.forEach((v, i) => {
    const n = num(v);
    if (n > previous) grants.push(make(i + 1, n - previous));
    previous = Math.max(previous, n);
  });
  return grants;
}

function spellChoices(key, table, overlay) {
  const grants = [];
  const cantrips = table.columns.Cantrips;
  if (cantrips)
    grants.push(
      ...increments(cantrips, (level, count) => ({
        type: "choice",
        id: `cantrips-${String(level)}`,
        choose: "spell",
        count,
        level,
        label: "Cantrips",
        from: { spells: { list: key, level: 0 } },
        replaceable: true,
      })),
    );
  const prepared = overlay.spellbook ?? table.columns["Prepared Spells"];
  const secrets = overlay.magicalSecrets;
  const listAt = (level) => (secrets && level >= secrets.level ? secrets.lists : key);
  if (prepared)
    grants.push(
      ...increments(prepared, (level, count) => ({
        type: "choice",
        id: `spells-${String(level)}`,
        choose: "spell",
        count,
        level,
        label: overlay.spellbook ? "Spellbook spells" : "Prepared spells",
        from: {
          spells: {
            list: listAt(level),
            minLevel: 1,
            maxLevel: highestSlot(table, level),
          },
        },
        replaceable: true,
        ...(overlay.spellbook && { prepared: false }),
      })),
    );
  // A spellbook holds more than the caster prepares: choose which (decision 0010).
  if (overlay.spellbook)
    grants.push(
      ...increments(table.columns["Prepared Spells"], (level, count) => ({
        type: "choice",
        id: `prepare-${String(level)}`,
        choose: "prepared-spell",
        count,
        level,
        label: "Prepared spells",
        from: { picked: "spells" },
      })),
    );
  return grants;
}

/** ASI levels and the level 19 Epic Boon, straight from the Class Features column. */
function featChoices(table, hasFightingStyle) {
  const extra = hasFightingStyle ? ["fighting-style"] : [];
  const grants = [];
  table.columns["Class Features"].forEach((cell, i) => {
    const level = i + 1;
    if (cell.includes("Ability Score Improvement"))
      grants.push({
        type: "choice",
        id: `asi-${String(level)}`,
        choose: "feat",
        count: 1,
        level,
        label: "Ability Score Improvement or feat",
        from: { feats: { category: ["general", "origin", ...extra] } },
      });
    if (cell.includes("Epic Boon"))
      grants.push({
        type: "choice",
        id: "epic-boon",
        choose: "feat",
        count: 1,
        level,
        label: "Epic Boon or feat",
        from: { feats: { category: ["epic-boon", "general", "origin", ...extra] } },
      });
  });
  return grants;
}

function masteryChoices(table, featureList, tags) {
  const column = table.columns["Weapon Mastery"];
  const make = (level, count) => ({
    type: "choice",
    id: `mastery-${String(level)}`,
    choose: "weapon-mastery",
    count,
    level,
    label: "Weapon Mastery",
    from: { weapons: { tags } },
    replaceable: true,
  });
  if (column) return increments(column, make);
  return featureList.some((f) => f.name === "Weapon Mastery") ? [make(1, 2)] : [];
}

/** First appearance of each feature name becomes a feature grant with its SRD text. */
function featureGrants(featureList, skip) {
  const seen = new Set();
  return featureList
    .filter((f) => !skip.has(f.name) && !seen.has(f.name) && seen.add(f.name))
    .map((f) => ({ type: "feature", value: f.name, level: f.level, summary: f.text }));
}

/** "Oath of Devotion Spells"-style tables: always-prepared spells by class level. */
function alwaysPreparedSpells(featureList, slug) {
  const grants = [];
  // One table only: Circle of the Land has a table per land, handled in the overlay.
  const single = (f) => f.raw.split("<table").length === 2;
  for (const f of featureList.filter((x) => / Spells$/.test(x.name) && single(x))) {
    const rows = tableRows(f.raw)
      .slice(1)
      .filter((r) => /^\d+$/.test(r[0]) && r.length === 2);
    for (const [level, spells] of rows)
      for (const name of spells.split(/, /))
        grants.push({
          type: "spell",
          value: slug(name.replace(/_/g, "")),
          level: Number(level),
          alwaysPrepared: true,
        });
  }
  return grants;
}

/** SRD option lists and table counts the overlay's builders need. */
function overlayContext(section, table, slug) {
  const withSlugs = (heading) =>
    optionBlocks(section, heading).map((b) => ({
      ...b,
      slug: slug(b.name),
      requires: b.requires.map(slug),
    }));
  const counts = table.columns["Eldritch Invocations"];
  return {
    metamagic: withSlugs("Metamagic Options"),
    invocations: withSlugs("Eldritch Invocation Options"),
    invocationCounts: counts
      ? increments(counts, (level, count) => ({ level, count }))
      : [],
  };
}

const SOURCE = (section) => ({ book: "SRD 5.2.1", section, urls: [], confidence: "srd" });

export function srdClasses(md, { slug, toolsByCategory }) {
  const classes = [];
  const subclasses = [];
  for (const section of md.split(/\n## /).slice(1)) {
    const name = section.split("\n")[0].trim();
    const key = slug(name);
    const overlay = CLASS_OVERLAY[key];
    const traits = coreTraits(section);
    const table = classTable(section, name);
    const classPart = section.slice(0, section.search(/\n### \w+ Subclass: /));
    const featureList = features(classPart.slice(classPart.indexOf("Class Features")));
    const hasFightingStyle = featureList.some((f) => f.name === "Fighting Style");
    const spellText =
      featureList.find((f) => f.name === "Spellcasting" || f.name === "Pact Magic")
        ?.text ?? "";
    const ability = /(\w+) is (?:your|the) spellcasting ability/
      .exec(spellText)?.[1]
      ?.toLowerCase();

    classes.push({
      kind: "class",
      key,
      name,
      summary: overlay.summary,
      source: SOURCE(`Classes › ${name}`),
      hitDie: num(traits["Hit Point Die"]),
      primaryAbilities: savesOf(traits["Primary Ability"]),
      subclassLevel: 3,
      ...(ability && {
        spellcasting: {
          ability,
          list: key,
          progression: overlay.progression,
          ...(table.columns.Cantrips && {
            cantripsKnown: table.columns.Cantrips.map(num),
          }),
          preparedSpells: table.columns["Prepared Spells"].map(num),
        },
      }),
      columns: Object.fromEntries(
        Object.entries(table.columns).filter(
          ([h]) => !["Level", "Proficiency Bonus", "Class Features"].includes(h),
        ),
      ),
      grants: [
        ...savesOf(traits["Saving Throw Proficiencies"]).map((value) => ({
          type: "save",
          value,
        })),
        ...skillGrants(traits["Skill Proficiencies"], slug),
        ...weaponGrants(traits["Weapon Proficiencies"]),
        ...armorGrants(traits["Armor Training"]),
        ...toolGrants(traits["Tool Proficiencies"], slug, toolsByCategory),
        equipmentChoice(traits["Starting Equipment"]),
        ...featureGrants(
          featureList,
          new Set(["Ability Score Improvement", "Epic Boon", `${name} Subclass`]),
        ),
        ...featChoices(table, hasFightingStyle),
        ...masteryChoices(table, featureList, overlay.masteryTags),
        ...spellChoices(key, table, overlay),
        ...overlay.grants(overlayContext(section, table, slug)),
      ],
    });

    const subMatch = /\n### \w+ Subclass: ([^\n]+)\n([\s\S]*)/.exec(section);
    if (subMatch) {
      const [, subName, body] = subMatch;
      const subKey = slug(subName);
      const subFeatures = features(`\n${body}`);
      subclasses.push({
        kind: "subclass",
        key: subKey,
        name: subName.trim(),
        class: key,
        source: SOURCE(`Classes › ${name} › ${subName.trim()}`),
        summary: stripTags(
          body.split("\n").find((l) => l.startsWith("_")) ?? "",
        ).replace(/_/g, ""),
        grants: [
          ...featureGrants(subFeatures, new Set()),
          ...alwaysPreparedSpells(subFeatures, slug),
          ...(SUBCLASS_OVERLAY[subKey] ?? []),
        ],
      });
    }
  }
  return { classes, subclasses };
}

/** `#### Name` + optional `_Prerequisite: …_` blocks under a `### …Options` heading. */
export function optionBlocks(md, heading) {
  const start = md.indexOf(`### ${heading}`);
  const end = md.indexOf("\n### ", start + 4);
  return [
    ...md.slice(start, end).matchAll(/\n#### ([^\n]+)\n([\s\S]*?)(?=\n#### |$)/g),
  ].map(([, name, body]) => {
    const pre = /_Prerequisite: ([^_]+)_/.exec(body)?.[1] ?? "";
    return {
      name: name.trim(),
      text: plainText(body),
      level: num(/Level (\d+)\+/.exec(pre)?.[1]),
      requires: [...pre.matchAll(/([A-Z][\w' ]+?) Invocation/g)].map((m) =>
        m[1].trim(),
      ),
      repeatable: /_Repeatable\._/.test(body),
    };
  });
}
