import { z } from "zod";

/** Pieces every content kind shares; re-exported from schema.ts. */

export const ABILITIES = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
] as const;
export const Ability = z.enum(ABILITIES);
export type Ability = z.infer<typeof Ability>;

export const Source = z.object({
  /** e.g. "SRD 5.2.1", "PHB 2024". */
  book: z.string(),
  section: z.string().optional(),
  urls: z.array(z.url()).default([]),
  /** "single" when only one source supports it (decision 0004). */
  confidence: z.enum(["srd", "confirmed", "single"]),
  notes: z.string().optional(),
});
export type Source = z.infer<typeof Source>;

/** Content keys are kebab-case slugs, unique within a kind. */
export const ContentKey = z.string().regex(/^[a-z0-9-]+$/);
