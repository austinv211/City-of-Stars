import { burstSet, type BurstParticle, type PortraitSize } from "@/addons/sdk";

/** One leaf of the burst (decision 0056). */
export type Leaf = BurstParticle;

const COLOURS = [
  "oklch(0.72 0.14 150)",
  "oklch(0.62 0.13 145)",
  "oklch(0.8 0.13 135)",
  "oklch(0.78 0.14 80)",
];
/** An ultimate form's burst mixes in bright gold leaves (decision 0059). */
const BRIGHT_GOLD = "oklch(0.86 0.15 88)";

/** The burst's leaves, `scale` 1 for the sheet's 128 px portrait. */
export function leafSet(count: number, scale: number, gold = false): Leaf[] {
  // One leaf in seven is autumn gold; the rest cycle three greens. An
  // ultimate form's burst turns every other leaf bright gold.
  return burstSet(count, scale, {
    colours: COLOURS,
    aspect: 0.62,
    colourOf: (i) => (gold && i % 2 === 1 ? BRIGHT_GOLD : COLOURS[i % 7 === 3 ? 3 : i % 3]),
  });
}

/** The sheet's big burst and the smaller one for cards and avatars. */
export const SHEET_LEAVES = leafSet(18, 1);
export const CARD_LEAVES = leafSet(7, 0.45);
export const SHEET_GOLD_LEAVES = leafSet(18, 1, true);
export const CARD_GOLD_LEAVES = leafSet(7, 0.45, true);

/** Polymorph's burst is arcane: the same leaves in three violets (decision 0069). */
const ARCANE = ["oklch(0.72 0.15 300)", "oklch(0.62 0.14 290)", "oklch(0.82 0.11 310)"];
const arcane = (leaves: Leaf[]) =>
  leaves.map((leaf, i) => ({ ...leaf, colour: ARCANE[i % 3] }));
export const SHEET_ARCANE_LEAVES = arcane(SHEET_LEAVES);
export const CARD_ARCANE_LEAVES = arcane(CARD_LEAVES);

/** The burst's leaves for the portrait's size: gold, arcane or green. */
export function leavesFor(size: PortraitSize, gold: boolean, arcane: boolean): Leaf[] {
  const sheet = size === "sheet";
  if (gold) return sheet ? SHEET_GOLD_LEAVES : CARD_GOLD_LEAVES;
  if (arcane) return sheet ? SHEET_ARCANE_LEAVES : CARD_ARCANE_LEAVES;
  return sheet ? SHEET_LEAVES : CARD_LEAVES;
}
