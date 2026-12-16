import { crValue, type MonsterContent } from "@/addons/sdk";

/** The bundle key and spell name of Polymorph (decision 0069). */
export const POLYMORPH = "polymorph";

/** Beasts a target of this level can become: CR at most their level, lowest first. */
export function polymorphBeasts(
  beasts: readonly MonsterContent[],
  targetLevel: number,
  search: string,
): MonsterContent[] {
  const words = search.trim().toLowerCase();
  return beasts.filter(
    (b) => crValue(b.cr) <= targetLevel && (!words || b.name.toLowerCase().includes(words)),
  );
}

/** What the DM is asked to apply: the Beast, its HP and the target. */
export function polymorphDetails(beast: MonsterContent, targetId: string) {
  return {
    transformation: { kind: "polymorph" as const, form: beast.key, hp: beast.hp },
    target: targetId,
  };
}
