import { describe, expect, it } from "vitest";
import {
  CLASS_BONUS_ACTIONS,
  CLASS_REACTIONS,
  STANDARD_ACTIONS,
} from "./actionCatalog";

const labels = (entries: { label: string }[] | undefined) =>
  (entries ?? []).map((e) => e.label);

describe("action catalog", () => {
  it("R8: lists the 2024 actions", () => {
    expect(labels(STANDARD_ACTIONS)).toEqual([
      "Attack",
      "Dash",
      "Disengage",
      "Dodge",
      "Help",
      "Hide",
      "Influence",
      "Magic",
      "Ready",
      "Search",
      "Study",
      "Utilize",
    ]);
  });

  it("R8: Monks spend Focus Points and Deflect Attacks", () => {
    const all = [
      ...labels(CLASS_BONUS_ACTIONS.Monk),
      ...labels(CLASS_REACTIONS.Monk),
    ].join(" ");
    expect(all).not.toMatch(/\bKi\b|Missiles/);
    expect(labels(CLASS_REACTIONS.Monk)).toContain("Deflect Attacks");
  });
});
