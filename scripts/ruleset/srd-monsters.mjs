/**
 * 2024 SRD stat blocks (docs/rules/monsters-A-Z.md and animals.md) as
 * monster content (decision 0012). Each block starts at a heading followed by
 * its italic "_Size Type, Alignment_" line.
 */

const SIZE = "Tiny|Small|Medium|Large|Huge|Gargantuan";
const TYPE_LINE = new RegExp(`^_((?:${SIZE})(?: or (?:${SIZE}))?) (.+), ([^,]+)_$`);
const SECTIONS = {
  Traits: "traits",
  Actions: "actions",
  "Bonus Actions": "bonusActions",
  Reactions: "reactions",
  "Legendary Actions": "legendaryActions",
};
const SECTION_HEADING =
  /^#{3,4} (Traits|Actions|Bonus Actions|Reactions|Legendary Actions)$/;
const ABILITY_NAMES = {
  STR: "strength",
  DEX: "dexterity",
  CON: "constitution",
  INT: "intelligence",
  WIS: "wisdom",
  CHA: "charisma",
};
const DAMAGE_TYPES = new Set(
  "acid bludgeoning cold fire force lightning necrotic piercing poison psychic radiant slashing thunder".split(
    " ",
  ),
);

/** "−1" uses a real minus sign in the SRD. */
const signed = (s) => Number(s.replace("−", "-"));

/** Strip the SRD's markdown and HTML down to the text a DM reads. */
const plain = (s) =>
  s
    .replace(/<br>\s*/g, "")
    .replace(/&emsp;/g, "")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/\*\*/g, "")
    .trim();

/** "**Senses** Darkvision 60 ft.; Passive Perception 10<br>" → the value. */
function line(block, label) {
  const m = block.match(new RegExp(`\\*\\*${label}\\*\\* (.+?)\\s*(?:<br>)?$`, "m"));
  return m ? plain(m[1]) : undefined;
}

function scores(block) {
  const cells = [...block.matchAll(/<td>(.*?)<\/td>/g)].map((m) => m[1].trim());
  const out = {};
  cells.forEach((cell, i) => {
    const ability = ABILITY_NAMES[cell.replace(/<\/?strong>/g, "")];
    // A few cells run the score and modifier together ("10 +0"), and
    // Will-o'-Wisp prints its STR modifier (-5) for the score: the lowest
    // score with that modifier is 1.
    if (ability) out[ability] = Math.max(1, parseInt(cells[i + 1], 10));
  });
  if (Object.keys(out).length !== 6) throw new Error("ability table");
  return out;
}

/** "Poison; Charmed, Exhaustion": damage types, then conditions. */
function immunities(text) {
  if (!text) return { damage: [], conditions: [] };
  const groups = text.split(";").map((g) =>
    g
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
  if (groups.length > 1) return { damage: groups[0], conditions: groups[1] };
  const isDamage = (s) => DAMAGE_TYPES.has(s.toLowerCase().split(" ")[0]);
  return {
    damage: groups[0].filter(isDamage),
    conditions: groups[0].filter((s) => !isDamage(s)),
  };
}

const list = (text) => (text ? text.split(",").map((s) => s.trim()) : []);

/** "_Hit:_ 12 (2d6 + 5) Bludgeoning damage" → the dice and type rolled. */
function attackOf(desc) {
  const bonus = desc.match(/Attack Roll:_ ([+−-]\d+)/)?.[1];
  const damage = desc.match(/\d+ \((\d+d\d+(?: [+−-] \d+)?)\) ([A-Z][a-z]+) damage/);
  return {
    ...(bonus && { attackBonus: signed(bonus) }),
    ...(damage && {
      damageDice: damage[1].replace(/ /g, "").replace("−", "-"),
      damageType: damage[2],
    }),
  };
}

/** "**_Name._** text" paragraphs; "&emsp;" lines continue the one before. */
function entries(text, withAttacks) {
  const out = [];
  for (const para of text.split(/\n\s*\n/)) {
    const head = para.match(/^\*\*_(.+?)\._\*\* ([\s\S]*)$/);
    if (head) {
      const raw = head[2].trim();
      out.push({
        name: head[1],
        desc: plain(raw.replace(/<br>\s*\n&emsp;/g, "\n")),
        ...(withAttacks && attackOf(raw)),
      });
    } else if (para.trim().startsWith("&emsp;") && out.length > 0) {
      out[out.length - 1].desc += `\n${plain(para)}`;
    }
  }
  return out;
}

function sections(lines) {
  const out = Object.fromEntries(Object.values(SECTIONS).map((s) => [s, []]));
  let current = null;
  let buffer = [];
  const flush = () => {
    if (current) out[current] = entries(buffer.join("\n"), current !== "traits");
    buffer = [];
  };
  for (const l of lines) {
    const heading = l.match(SECTION_HEADING);
    if (heading) {
      flush();
      current = SECTIONS[heading[1]];
    } else buffer.push(l);
  }
  flush();
  return out;
}

/** "10 (XP 5,900, or 7,200 in lair; PB +4)"; a few say "3 (700 XP; PB +2)". */
function challenge(text) {
  const m = text.match(/^(\d+(?:\/\d+)?) \((?:XP ([\d,]+)|([\d,]+) XP)/);
  if (!m) throw new Error(`CR "${text}"`);
  return { cr: m[1], xp: Number((m[2] ?? m[3]).replace(/,/g, "")) };
}

function monster(name, typeLine, body, { slug, source }) {
  const [, size, type, alignment] = typeLine.match(TYPE_LINE);
  const head = body.split(/\n#{3,4} (?:Traits|Actions)/)[0];
  const hp = head.match(/\*\*HP\*\* (\d+)(?: \(([^)]+)\))?/);
  const speed = line(head, "Speed") ?? "";
  const immune = immunities(line(head, "Immunities"));
  const { cr, xp } = challenge(line(head, "CR"));
  const extras = [
    ["Skills", line(head, "Skills")],
    ["Gear", line(head, "Gear")],
  ].filter(([, v]) => v);
  return {
    kind: "monster",
    key: slug(name),
    name,
    summary: `${size} ${type}, ${alignment} · CR ${cr}`,
    source,
    size,
    type,
    alignment,
    ac: Number(head.match(/\*\*AC\*\* (\d+)/)[1]),
    initiative: signed(head.match(/\*\*Initiative\*\* ([+−-]\d+)/)[1]),
    hp: Number(hp[1]),
    ...(hp[2] && { hitDice: hp[2] }),
    speed,
    walkSpeed: Number(speed.match(/^(\d+) ft/)?.[1] ?? 0),
    scores: scores(head),
    senses: line(head, "Senses") ?? "",
    languages: line(head, "Languages") ?? "",
    cr,
    xp,
    resistances: list(line(head, "Resistances")),
    vulnerabilities: list(line(head, "Vulnerabilities")),
    damageImmunities: immune.damage,
    conditionImmunities: immune.conditions,
    ...(extras.length > 0 && {
      details: extras.map(([k, v]) => `${k}: ${v}`).join("\n"),
    }),
    ...sections(body.split("\n")),
  };
}

/** Every stat block in one SRD file. */
export function srdMonsters(md, ctx) {
  const lines = md.split("\n");
  const starts = [];
  lines.forEach((l, i) => {
    const name = l.match(/^#{2,3} (.+)$/)?.[1];
    if (name && TYPE_LINE.test(lines[i + 2] ?? "")) starts.push({ i, name });
  });
  return starts.map(({ i, name }, n) => {
    const end = starts[n + 1]?.i ?? lines.length;
    // A group heading ("## Animated Objects") ends the block before it.
    let stop = end;
    for (let j = i + 3; j < end; j++) {
      if (/^## /.test(lines[j])) {
        stop = j;
        break;
      }
    }
    try {
      return monster(name, lines[i + 2], lines.slice(i + 3, stop).join("\n"), ctx);
    } catch (e) {
      throw new Error(`${name}: ${e.message}`);
    }
  });
}
