#!/usr/bin/env node
/**
 * Generate SRD-derived ruleset content (decision 0002) from docs/rules/:
 * weapons, armor, gear, tools, spells, monsters, classes and SRD subclasses. Deterministic: rerunning with the same SRD
 * produces identical files. Hand-authored kinds (species, backgrounds,
 * feats, non-SRD subclasses) are not touched; class choices come from
 * class-overlay.mjs.
 *
 *   npm run ruleset:import   (also formats the output with Prettier)
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { srdClasses } from "./srd-classes.mjs";
import { srdMonsters } from "./srd-monsters.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const RULES = path.join(ROOT, "docs/rules");
const OUT = path.join(ROOT, "content/rulesets/dnd-2024");
const SOURCE = { book: "SRD 5.2.1", urls: [], confidence: "srd" };

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** SRD files are CRLF with a BOM; normalize so line regexes behave. */
const read = (file) =>
  readFileSync(path.join(RULES, file), "utf8")
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n");

function write(kind, file, items) {
  const dir = path.join(OUT, kind);
  mkdirSync(dir, { recursive: true });
  const sorted = [...items].sort((a, b) => a.key.localeCompare(b.key));
  writeFileSync(path.join(dir, file), JSON.stringify(sorted, null, 2) + "\n");
  console.log(`${kind}/${file}: ${sorted.length}`);
}

// ── Weapons ─────────────────────────────────────────────────────────────────

function weapons() {
  const md = read("equipment.md");
  const table = md.slice(
    md.indexOf("<th>Mastery</th>"),
    md.indexOf("</table>", md.indexOf("<th>Mastery</th>")),
  );
  const out = [];
  let group = "";
  for (const row of table.split("<tr>").slice(1)) {
    const header = row.match(/<em>(Simple|Martial) (Melee|Ranged) Weapons<\/em>/);
    if (header) {
      group = `${header[1].toLowerCase()}-${header[2].toLowerCase()}`;
      continue;
    }
    const cells = [...row.matchAll(/<td>(.*?)<\/td>/g)].map((m) => m[1].trim());
    if (cells.length < 4) continue;
    const [name, damageCell, properties, mastery, weight, cost] = cells;
    const [category, reach] = group.split("-");
    const props =
      properties === "—"
        ? []
        : properties.split(",").map((p) => slug(p.replace(/\(.*\)/, "")));
    const tags = [
      category,
      reach,
      group,
      ...props,
      ...props.map((p) => `${category}-${p}`),
    ];
    const listed = properties === "—" ? [] : splitProperties(properties);
    const [dice, type] = damageCell.split(" ");
    const range = properties.match(/Range (\d+)\/(\d+)/);
    const versatile = properties.match(/Versatile \((\d+d\d+)\)/);
    out.push({
      kind: "weapon",
      key: slug(name),
      name,
      category: group,
      mastery,
      tags: [...new Set(tags)],
      damage: { dice, type: type.toLowerCase() },
      ...(versatile && { versatile: versatile[1] }),
      ...(range && { range: { normal: Number(range[1]), long: Number(range[2]) } }),
      properties: listed,
      weight,
      cost,
      source: SOURCE,
    });
  }
  return out;
}

/** Split "Ammunition (Range 80/320; Bolt), Loading" on commas outside brackets. */
function splitProperties(text) {
  return text.split(/,(?![^(]*\))/).map((p) => p.trim());
}

/** Rows of the first <table> after `marker`, as arrays of cell text. */
function tableRows(md, marker) {
  const start = md.indexOf(marker);
  if (start < 0) throw new Error(`table "${marker}" not found`);
  const table = md.slice(start, md.indexOf("</table>", start));
  return table
    .split("<tr>")
    .slice(1)
    .map((row) =>
      [...row.matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/g)].map((m) => m[1].trim()),
    );
}

// ── Armor ───────────────────────────────────────────────────────────────────

function armor() {
  const md = read("equipment.md");
  const out = [];
  let category = "";
  for (const cells of tableRows(md, "**Armor**").slice(1)) {
    const header = cells[0].match(/<em>(Light|Medium|Heavy) Armor|<em>Shield/);
    if (header) {
      category = (header[1] ?? "shield").toLowerCase();
      continue;
    }
    if (cells.length < 6) continue;
    const [name, ac, strength, stealth, weight, cost] = cells;
    const acRule = ac.match(/^\+?(\d+)( \+ Dex modifier)?(?: \(max (\d+)\))?/);
    if (!acRule) throw new Error(`armor AC "${ac}"`);
    out.push({
      kind: "armor",
      key: slug(name),
      name,
      category,
      baseAc: Number(acRule[1]),
      addDex: !!acRule[2],
      maxDex: acRule[3] ? Number(acRule[3]) : null,
      strength: Number(strength.match(/\d+/)?.[0] ?? 0),
      stealthDisadvantage: stealth === "Disadvantage",
      weight,
      cost,
      source: SOURCE,
    });
  }
  return out;
}

// ── Adventuring gear ────────────────────────────────────────────────────────

/** Gear rows that stand for a family; each variant becomes its own item. */
const variant = (cell) => cell.replace(/\s*\(.*\)$/, "");
const GEAR_FAMILIES = {
  Ammunition: {
    table: "**Ammunition**",
    name: (c) => `${c[0]} (${c[1]})`,
    weight: (c) => c[3],
    cost: (c) => c[4],
  },
  "Arcane Focus": {
    table: "**Arcane Focuses**",
    name: (c) => `Arcane Focus (${variant(c[0])})`,
    weight: (c) => c[1],
    cost: (c) => c[2],
  },
  "Druidic Focus": {
    table: "**Druidic Focuses**",
    name: (c) => `Druidic Focus (${variant(c[0])})`,
    weight: (c) => c[1],
    cost: (c) => c[2],
  },
  "Holy Symbol": {
    table: "**Holy Symbols**",
    name: (c) => `Holy Symbol (${variant(c[0])})`,
    weight: (c) => c[1],
    cost: (c) => c[2],
  },
};

function gear() {
  const md = read("equipment.md");
  const section = md.slice(
    md.indexOf("## Adventuring Gear"),
    md.indexOf("## Mounts and Vehicles"),
  );
  // "#### Name (cost)" entries; the first paragraph is the summary.
  const entries = new Map();
  for (const m of section.matchAll(/^#### (.+?) \(([^)]*)\)\n\n(.+)$/gm))
    entries.set(m[1], m[3].trim());

  const item = (name, weight, cost, summary) => {
    const pack = summary.match(/contains the following items: (.+?)\.?$/);
    return {
      kind: "gear",
      key: slug(name),
      name,
      summary,
      weight,
      cost,
      ...(pack && { contents: pack[1].replace(/, and /, ", ").split(", ") }),
      source: SOURCE,
    };
  };

  const out = [];
  for (const cells of tableRows(section, "**Adventuring Gear**").slice(1)) {
    if (cells.length < 3) continue;
    const [name, weight, cost] = cells;
    // "Spell Scroll (Cantrip)" is described under "Spell Scroll".
    const summary = entries.get(name) ?? entries.get(variant(name)) ?? "";
    const family = GEAR_FAMILIES[name];
    if (!family) {
      out.push(item(name, weight, cost, summary));
      continue;
    }
    for (const c of tableRows(section, family.table).slice(1)) {
      if (c.length >= 3)
        out.push(item(family.name(c), family.weight(c), family.cost(c), summary));
    }
  }
  return out;
}

// ── Tools ───────────────────────────────────────────────────────────────────

function tools() {
  const md = read("equipment.md");
  const section = md.slice(
    md.indexOf("#### Artisan's Tools"),
    md.indexOf("\n### ", md.indexOf("#### Other Tools")),
  );
  const out = [];
  let category = "artisan";
  const lines = section.split("\n");
  lines.forEach((line, i) => {
    if (line.startsWith("#### Other Tools")) category = "other";
    const heading = line.match(/^\*\*(.+?) \(([\d,]+ GP|Varies)\)\*\*$/);
    const name = heading?.[1];
    if (name && name !== "Gaming Set" && name !== "Musical Instrument") {
      // "**Ability:** Intelligence **Weight:** 8 lb." follows the heading.
      const after = lines.slice(i + 1, i + 3).join(" ");
      const weight = after.match(/\*\*Weight:\*\* ([^*]+?)\s*(?:\*\*|$)/)?.[1];
      out.push({
        kind: "tool",
        key: slug(name),
        name,
        category,
        tags: [],
        ...(weight && { weight }),
        cost: heading[2],
        source: SOURCE,
      });
    }
    const variants = line.match(/^\*\*Variants:\*\* (.+)$/)?.[1];
    if (variants) {
      const variantCategory = /dragonchess|playing cards/i.test(variants)
        ? "gaming"
        : "musical";
      for (const v of variants.split(/,(?![^(]*\))/)) {
        const vName = v.replace(/\(.*?\)/g, "").trim();
        const title = vName.charAt(0).toUpperCase() + vName.slice(1);
        const label = variantCategory === "gaming" ? `${title} (gaming set)` : title;
        out.push({
          kind: "tool",
          key: slug(vName),
          name: label,
          category: variantCategory,
          tags: [],
          ...(v.match(/\(([^)]+)\)/) && { cost: v.match(/\(([^)]+)\)/)[1] }),
          source: SOURCE,
        });
      }
    }
  });
  return out;
}

// ── Spells ──────────────────────────────────────────────────────────────────

function field(body, name) {
  return body.match(new RegExp(`\\*\\*${name}:\\*\\* (.+)`))?.[1].trim() ?? "";
}

/** The base damage and how it's delivered, for spells that deal damage. */
function damageOf(text) {
  const hit = text.match(
    /(?:takes?|taking|deals?|dealing) (\d+d\d+)(?: plus \d+d\d+ \w+)?(?: \+ [^ ]+)? (\w+ damage|damage of a type you choose)/,
  );
  if (!hit) return undefined;
  const attack = text.match(/make an? (melee|ranged) spell attack/i);
  const save = text.match(
    /(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/,
  );
  if (!attack && !save) return undefined;
  const delivery = attack ? attack[1].toLowerCase() : { save: save[1].toLowerCase() };
  const type = hit[2].startsWith("damage of")
    ? "chosen"
    : hit[2].split(" ")[0].toLowerCase();
  return { dice: hit[1], type, delivery };
}

function spells() {
  const md = read("spells.md");
  const start = md.indexOf("## Spell Descriptions");
  const blocks = md
    .slice(start)
    .split(/\n#### /)
    .slice(1);
  const out = [];
  for (const block of blocks) {
    const [nameLine, ...rest] = block.split("\n");
    const body = rest.join("\n");
    const header = body.match(/^_(?:Level (\d) (\w+)|(\w+) Cantrip) \(([^)]+)\)_/m);
    if (!header) continue;
    const level = header[1] ? Number(header[1]) : 0;
    const school = (header[2] ?? header[3]).toLowerCase();
    const castingTime = field(body, "Casting Time");
    const duration = field(body, "Duration");
    const text = body.split(/\*\*Duration:\*\*.*\n/)[1]?.trim() ?? "";
    const spell = {
      kind: "spell",
      key: slug(nameLine),
      name: nameLine.trim(),
      summary: text,
      source: SOURCE,
      level,
      school,
      classes: header[4].split(",").map((c) => slug(c)),
      ritual: /Ritual/.test(castingTime),
      concentration: /^Concentration/.test(duration),
      castingTime: castingTime.replace(/ or Ritual$/, ""),
      range: field(body, "Range"),
      components: [...new Set(field(body, "Components").match(/\b[VSM]\b/g) ?? [])],
      duration,
    };
    const damage = damageOf(text);
    if (damage) spell.damage = damage;
    out.push(spell);
  }
  return out;
}

// ── Skills and languages ────────────────────────────────────────────────────
// Short, stable lists: transcribed from the SRD's skill table
// (playing-the-game.md) and the Standard/Rare Languages tables
// (character-creation.md, "Choose Languages").

const SKILLS = {
  Acrobatics: "dexterity",
  "Animal Handling": "wisdom",
  Arcana: "intelligence",
  Athletics: "strength",
  Deception: "charisma",
  History: "intelligence",
  Insight: "wisdom",
  Intimidation: "charisma",
  Investigation: "intelligence",
  Medicine: "wisdom",
  Nature: "intelligence",
  Perception: "wisdom",
  Performance: "charisma",
  Persuasion: "charisma",
  Religion: "intelligence",
  "Sleight of Hand": "dexterity",
  Stealth: "dexterity",
  Survival: "wisdom",
};
const STANDARD_LANGUAGES = [
  "Common",
  "Common Sign Language",
  "Draconic",
  "Dwarvish",
  "Elvish",
  "Giant",
  "Gnomish",
  "Goblin",
  "Halfling",
  "Orc",
];
const RARE_LANGUAGES = [
  "Abyssal",
  "Celestial",
  "Deep Speech",
  "Druidic",
  "Infernal",
  "Primordial",
  "Sylvan",
  "Thieves' Cant",
  "Undercommon",
];

const skills = () =>
  Object.entries(SKILLS).map(([name, ability]) => ({
    kind: "skill",
    key: slug(name),
    name,
    category: "skill",
    ability,
    tags: [],
    source: SOURCE,
  }));

const languages = () => [
  ...STANDARD_LANGUAGES.map((name) => ({
    kind: "language",
    key: slug(name),
    name,
    category: "standard",
    tags: [],
    source: SOURCE,
  })),
  ...RARE_LANGUAGES.map((name) => ({
    kind: "language",
    key: slug(name),
    name,
    category: "rare",
    tags: [],
    source: SOURCE,
  })),
];

write("skills", "srd.json", skills());
write("languages", "srd.json", languages());
write("weapons", "srd.json", weapons());
write("tools", "srd.json", tools());
write("armor", "srd.json", armor());
write("gear", "srd.json", gear());
write("spells", "srd.json", spells());
write("monsters", "srd.json", [
  ...srdMonsters(read("monsters-A-Z.md"), { slug, source: SOURCE }),
  ...srdMonsters(read("animals.md"), { slug, source: SOURCE }),
]);

const toolsByCategory = {};
for (const t of tools()) (toolsByCategory[t.category] ??= []).push(t.key);
const { classes, subclasses } = srdClasses(read("classes.md"), {
  slug,
  toolsByCategory,
});
for (const c of classes) write("classes", `${c.key}.json`, [c]);
write("subclasses", "srd.json", subclasses);
