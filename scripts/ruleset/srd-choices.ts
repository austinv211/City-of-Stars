#!/usr/bin/env node
/**
 * The SRD 5.2.1 choice audit (plan feature-choices, R6). Lists every class
 * feature, subclass feature, species trait and feat whose SRD text offers a
 * choice, and maps each to the content choices that sit in its row.
 *
 *   npx tsx scripts/ruleset/srd-choices.ts           # print what's unmapped
 *   npx tsx scripts/ruleset/srd-choices.ts --write   # add new hits to the audit
 *
 * The SRD text lives in docs/rules/ (gitignored), so this runs locally; the
 * committed audit is what content.srd-audit.test.ts checks in CI.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadRulesetFromDisk } from "../../src/frontend/lib/ruleset/disk";
import { buildCharacter, indexContent } from "../../src/frontend/lib/ruleset/engine";
import { choiceHome } from "../../src/frontend/features/characters/lib/choiceHome";

const ROOT = path.resolve(import.meta.dirname, "../..");
const RULES = path.join(ROOT, "docs/rules");
export const AUDIT_PATH = path.join(ROOT, "docs/references/srd-choice-audit.json");

/** A content choice id, or why the SRD's wording isn't a build choice. */
export type AuditEntry = { choices: string[] } | { not: string };

/** Words that offer a choice. Each hit is mapped or explained in the audit. */
const OFFERS = /\b(choose|chosen|of your choice|you pick|choice)\b/i;

interface SrdFeature {
  /** "Class: Fighter / Fighting Style", "Species: Elf / Elven Lineage", "Feat: Skilled". */
  id: string;
  owner: { kind: "class" | "subclass" | "species" | "feat"; name: string };
  name: string;
  text: string;
}

function sections(markdown: string, level: string): [string, string][] {
  const parts = markdown.split(new RegExp(`^${level} `, "m")).slice(1);
  return parts.map((p) => {
    const nl = p.indexOf("\n");
    return [p.slice(0, nl).trim(), p.slice(nl + 1)];
  });
}

function classFeatures(md: string): SrdFeature[] {
  const out: SrdFeature[] = [];
  for (const [cls, body] of sections(md, "##")) {
    for (const [heading, part] of sections(body, "###")) {
      const sub = /Subclass: (.+)$/.exec(heading)?.[1];
      for (const [title, text] of sections(part, "####")) {
        const name = title.replace(/^Level \d+: /, "");
        if (name === title) continue;
        const owner = sub
          ? { kind: "subclass" as const, name: sub }
          : { kind: "class" as const, name: cls };
        out.push({
          id: `${owner.kind === "class" ? "Class" : "Subclass"}: ${owner.name} / ${name}`,
          owner,
          name,
          text,
        });
      }
    }
  }
  return out;
}

function speciesTraits(md: string): SrdFeature[] {
  const species = md.split(/^## Character Species/m)[1] ?? "";
  const out: SrdFeature[] = [];
  for (const [name, body] of sections(species, "####")) {
    for (const m of body.matchAll(
      /^_([^_]+)\._ ([\s\S]*?)(?=^_[^_]+\._ |^#|(?![\s\S]))/gm,
    )) {
      const trait = m[1].trim();
      out.push({
        id: `Species: ${name} / ${trait}`,
        owner: { kind: "species", name },
        name: trait,
        text: m[2],
      });
    }
  }
  return out;
}

function feats(md: string): SrdFeature[] {
  return sections(md, "####").map(([name, text]) => ({
    id: `Feat: ${name}`,
    owner: { kind: "feat" as const, name },
    name,
    text,
  }));
}

/** Every SRD feature whose text offers a choice. */
export function srdChoiceFeatures(): SrdFeature[] {
  const read = (f: string) => readFileSync(path.join(RULES, f), "utf8");
  return [
    ...classFeatures(read("classes.md")),
    ...speciesTraits(read("character-origins.md")),
    ...feats(read("feats.md")),
  ].filter((f) => OFFERS.test(f.text));
}

export const srdAvailable = () => existsSync(path.join(RULES, "classes.md"));

/** Content choices whose home is this feature, found by building at level 20. */
function mappedChoices(): Map<string, string[]> {
  const ruleset = indexContent(loadRulesetFromDisk("dnd-2024").content);
  const found = new Map<string, Set<string>>();
  const note = (id: string, choiceId: string) =>
    found.set(id, (found.get(id) ?? new Set()).add(choiceId));
  const base = { level: 20, backgroundAbilities: {}, background: "sage" };
  const builds = [
    ...ruleset.all("class").flatMap((c) =>
      [null, ...ruleset.all("subclass").filter((s) => s.class === c.key)].map((s) => ({
        ...base,
        species: "human",
        class: c.key,
        subclass: s?.key ?? null,
      })),
    ),
    ...ruleset
      .all("species")
      .map((s) => ({ ...base, species: s.key, class: "fighter", subclass: null })),
  ];
  /** A feat's pick reads the same whatever granted the feat: "feat:<key>/<id>". */
  const featPath = (p: string) => {
    const m = /:([a-z0-9-]+)\/([^/:]+)$/.exec(p);
    return m && !p.startsWith("feat:") && ruleset.get("feat", m[1])
      ? `feat:${m[1]}/${m[2]}`
      : p;
  };
  for (const selection of builds) {
    const built = buildCharacter(ruleset, selection, {});
    for (const c of built.choices) {
      const home = choiceHome(c, built.features);
      const pick = featPath(c.path.replace(/(-\d+)+$/, ""));
      if (home?.kind === "group") {
        const [kind, owner] = c.source.split(": ");
        const feature = GROUP_FEATURE[pick.split("/").pop() ?? ""];
        const name =
          kind === "Class" && owner === "Warlock" && feature === "Spellcasting"
            ? "Pact Magic"
            : feature;
        if (name) note(`${kind}: ${owner} / ${name}`, pick);
      }
      if (home?.kind !== "row") continue;
      const [kind, owner] = home.source.split(": ");
      const id =
        kind === "Feat" ? `Feat: ${owner}` : `${kind}: ${owner} / ${home.name}`;
      note(id, pick);
    }
  }
  for (const feat of ruleset.all("feat"))
    for (const g of feat.grants)
      if (g.type === "choice") note(`Feat: ${feat.name}`, `feat:${feat.key}/${g.id}`);
  return new Map([...found].map(([k, v]) => [k, [...v].sort()]));
}

/** Group picks (decision 0015) and the SRD feature that grants them. */
const GROUP_FEATURE: Record<string, string> = {
  asi: "Ability Score Improvement",
  "epic-boon": "Epic Boon",
  cantrips: "Spellcasting",
  spells: "Spellcasting",
  prepare: "Spellcasting",
};

/** "Elven Lineage" is the row "Elven Lineage spells"; "Magic Initiate" is "Magic Initiate (Cleric)". */
function lookup(mapped: Map<string, string[]>, id: string): string[] | undefined {
  if (/ Subclass$/.test(id)) return ["selection:subclass"];
  const exact = mapped.get(id);
  if (exact) return exact;
  const hits = [...mapped].filter(([key]) => key.startsWith(id)).flatMap(([, c]) => c);
  return hits.length ? [...new Set(hits)].sort() : undefined;
}

export function loadAudit(): Record<string, AuditEntry> {
  return existsSync(AUDIT_PATH)
    ? (JSON.parse(readFileSync(AUDIT_PATH, "utf8")) as Record<string, AuditEntry>)
    : {};
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const audit = loadAudit();
  const mapped = mappedChoices();
  const todo: string[] = [];
  for (const f of srdChoiceFeatures()) {
    const choices = lookup(mapped, f.id);
    const known = audit[f.id];
    if (choices && !(known && "not" in known && known.not !== "TODO"))
      audit[f.id] = { choices };
    else if (!(f.id in audit)) {
      audit[f.id] = { not: "TODO" };
      todo.push(`${f.id}: ${f.text.replace(/\s+/g, " ").slice(0, 160)}`);
    }
  }
  if (process.argv.includes("--write")) {
    const sorted = Object.fromEntries(
      Object.entries(audit).sort(([a], [b]) => a.localeCompare(b)),
    );
    writeFileSync(AUDIT_PATH, `${JSON.stringify(sorted, null, 2)}\n`);
  }
  console.log(todo.join("\n\n"));
  console.log(
    `\n${String(todo.length)} unmapped of ${String(Object.keys(audit).length)}`,
  );
}
