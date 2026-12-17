/** HP that Hit Dice heal: each die its face + CON modifier, at least 1. */
export function healedBy(faces: readonly number[], conMod: number): number {
  return faces.reduce((sum, face) => sum + Math.max(1, face + conMod), 0);
}
