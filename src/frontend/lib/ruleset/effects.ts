import type { Ability } from "./schema";
import type { BuiltCharacter } from "./types";

/**
 * Reading a build's effect grants (decision 0019). The sheet's modules ask
 * these rather than looking for particular feats or options.
 */

/** The ability a spell from the build is cast with, when a pick set one. */
export function spellCastingAbility(
  built: BuiltCharacter,
  spellKey: string,
): Ability | null {
  const casting = built.effects.filter(
    (e) => e.kind === "casting-ability" && e.ability,
  );
  for (const spell of built.spells.filter((s) => s.key === spellKey)) {
    const match = casting.find(
      (e) => spell.via === e.scope || spell.via.startsWith(`${e.scope}/`),
    );
    if (match?.ability) return match.ability;
  }
  return null;
}
