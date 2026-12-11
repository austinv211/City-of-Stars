import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { Content, type ContentInput } from "./schema";

/**
 * Node-only: read a ruleset's content files (decision 0002). Used by tests
 * and scripts/ruleset/sync.ts; the app reads ruleset_content from the
 * database instead, so this must never be imported by app code.
 */

export const RULESETS_DIR = path.resolve(
  import.meta.dirname,
  "../../../../content/rulesets",
);

export interface ContentFileError {
  file: string;
  index: number;
  message: string;
}

export function loadRulesetFromDisk(ruleset: string): {
  content: Content[];
  errors: ContentFileError[];
} {
  const root = path.join(RULESETS_DIR, ruleset);
  const content: Content[] = [];
  const errors: ContentFileError[] = [];
  if (!existsSync(root))
    return {
      content,
      errors: [{ file: root, index: -1, message: "ruleset folder missing" }],
    };

  for (const kindDir of readdirSync(root, { withFileTypes: true }).filter((d) =>
    d.isDirectory(),
  )) {
    for (const file of readdirSync(path.join(root, kindDir.name)).filter((f) =>
      f.endsWith(".json"),
    )) {
      const rel = `${kindDir.name}/${file}`;
      const raw = JSON.parse(
        readFileSync(path.join(root, kindDir.name, file), "utf8"),
      ) as ContentInput | ContentInput[];
      (Array.isArray(raw) ? raw : [raw]).forEach((item, index) => {
        const parsed = Content.safeParse(item);
        if (parsed.success) content.push(parsed.data);
        else
          errors.push({
            file: rel,
            index,
            message: parsed.error.issues
              .map((i) => `${i.path.join(".")}: ${i.message}`)
              .join("; "),
          });
      });
    }
  }
  return { content, errors };
}
