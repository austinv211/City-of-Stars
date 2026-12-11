import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadRuleset } from "./load";

/** A client whose server, like PostgREST's max_rows, returns at most 1000 rows a request. */
function fakeClient(total: number) {
  const rows = Array.from({ length: total }, (_, i) => ({
    data: {
      kind: "language",
      key: `l${String(i)}`,
      name: `L${String(i)}`,
      category: "standard",
      source: { book: "t", confidence: "srd" },
    },
  }));
  const query = {
    select: () => query,
    eq: () => query,
    order: () => query,
    range: (from: number, to: number) =>
      Promise.resolve({
        data: rows.slice(from, Math.min(to + 1, from + 1000)),
        error: null,
      }),
  };
  return { from: () => query } as unknown as SupabaseClient;
}

describe("loadRuleset", () => {
  it("R9: reads every row past the server's 1000-row cap", async () => {
    const ruleset = await loadRuleset(fakeClient(2345), "paged-test");
    expect(ruleset.all("language")).toHaveLength(2345);
  });
});
