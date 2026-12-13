import { describe, expect, it } from "vitest";
import {
  loadAudit,
  srdAvailable,
  srdChoiceFeatures,
} from "../../../../scripts/ruleset/srd-choices";
import { loadRulesetFromDisk } from "./disk";
import type { Grant } from "./schema";

/**
 * SRD 5.2.1 choice audit (plan feature-choices, R6): every SRD feature that
 * offers a choice maps to content choices, or says why it isn't a build pick.
 */

const audit = loadAudit();

/** Every choice path the content defines, numbers stripped: "class:fighter/asi". */
function contentPaths(): Set<string> {
  const out = new Set<string>(["selection:subclass"]);
  const walk = (grants: readonly Grant[], owner: string) => {
    for (const g of grants) {
      if (g.type !== "choice") continue;
      const path = `${owner}/${g.id.replace(/(-\d+)+$/, "")}`;
      out.add(path);
      for (const o of g.options ?? []) walk(o.grants, `${path}:${o.key}`);
    }
  };
  for (const item of loadRulesetFromDisk("dnd-2024").content)
    if ("grants" in item) walk(item.grants, `${item.kind}:${item.key}`);
  return out;
}

describe("SRD choice audit", () => {
  it("R6: every mapped SRD choice names choices the content has", () => {
    const paths = contentPaths();
    const missing = Object.entries(audit).flatMap(([feature, entry]) =>
      "choices" in entry
        ? entry.choices.filter((c) => !paths.has(c)).map((c) => `${feature} → ${c}`)
        : [],
    );
    expect(missing).toEqual([]);
  });

  it("R6: every unmapped SRD choice says why", () => {
    const unexplained = Object.entries(audit)
      .filter(([, e]) => "not" in e && (e.not === "TODO" || e.not.trim() === ""))
      .map(([feature]) => feature);
    expect(unexplained).toEqual([]);
  });

  // docs/rules is gitignored: this half runs where the SRD text is checked out.
  it.skipIf(!srdAvailable())(
    "R6: every SRD feature that offers a choice is in the audit",
    () => {
      const absent = srdChoiceFeatures()
        .map((f) => f.id)
        .filter((id) => !(id in audit));
      expect(absent).toEqual([]);
    },
  );
});
