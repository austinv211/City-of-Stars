import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadRulesetFromDisk } from "./disk";
import { loadRuleset } from "./load";

const disk = loadRulesetFromDisk("dnd-2024");
const monster = (key: string) => {
  const m = disk.content.find((c) => c.kind === "monster" && c.key === key);
  if (!m) throw new Error(key);
  return m;
};

/**
 * A client that applies the loader's kind and type filters, and, like
 * PostgREST's max_rows, returns at most 1000 rows a request.
 */
function fakeClient(languages: number, monsters: unknown[] = []) {
  const rows: Record<string, unknown>[] = [
    ...Array.from({ length: languages }, (_, i) => ({
      kind: "language",
      key: `l${String(i)}`,
      name: `L${String(i)}`,
      category: "standard",
      source: { book: "t", confidence: "srd" },
    })),
    ...(monsters as Record<string, unknown>[]),
  ];
  const filters: string[] = [];
  const from = () => {
    const tests: ((r: Record<string, unknown>) => boolean)[] = [];
    const field = (r: Record<string, unknown>, col: string) =>
      String(col === "data->>type" ? r.type : r[col]);
    const query = {
      select: () => query,
      eq: (col: string, value: string) => {
        filters.push(`${col}=${value}`);
        if (col !== "ruleset") tests.push((r) => field(r, col) === value);
        return query;
      },
      neq: (col: string, value: string) => {
        filters.push(`${col}!=${value}`);
        tests.push((r) => field(r, col) !== value);
        return query;
      },
      like: (col: string, pattern: string) => {
        filters.push(`${col}~${pattern}`);
        tests.push((r) => field(r, col).startsWith(pattern.replace("%", "")));
        return query;
      },
      order: () => query,
      range: (start: number, to: number) => {
        const hits = rows.filter((r) => tests.every((t) => t(r)));
        return Promise.resolve({
          data: hits
            .slice(start, Math.min(to + 1, start + 1000))
            .map((data) => ({ data })),
          error: null,
        });
      },
    };
    return query;
  };
  return { client: { from } as unknown as SupabaseClient, filters };
}

describe("loadRuleset", () => {
  it("R9: reads every row past the server's 1000-row cap", async () => {
    const ruleset = await loadRuleset(fakeClient(2345).client, "paged-test");
    expect(ruleset.all("language")).toHaveLength(2345);
  });

  it("R9, follow-ups R1: carries the Beasts for Wild Shape, not the other monsters", async () => {
    const fake = fakeClient(3, [monster("wolf"), monster("goblin-warrior")]);
    const ruleset = await loadRuleset(fake.client, "beasts-test");
    expect(fake.filters).toContain("kind!=monster");
    expect(ruleset.all("monster").map((m) => m.key)).toEqual(["wolf"]);
  });
});
