import { crValue, type MonsterContent, type NewRollRequest } from "@/addons/sdk";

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
    (b) =>
      crValue(b.cr) <= targetLevel && (!words || b.name.toLowerCase().includes(words)),
  );
}

/** What the DM is asked to apply: the Beast, its HP and the target. */
export function polymorphDetails(beast: MonsterContent, targetId: string) {
  return {
    transformation: { kind: "polymorph" as const, form: beast.key, hp: beast.hp },
    target: targetId,
  };
}

/** The picked Beast, if a target of this level can still become it. */
export function fitsTarget(beast: MonsterContent | null, targetLevel: number) {
  return beast && crValue(beast.cr) <= targetLevel ? beast : null;
}

/**
 * An enemy's Polymorph (decision 0092): the target's Wisdom save, whose
 * failure the database turns into the Beast. The Beast isn't named to the
 * player until it happens.
 */
export function enemyPolymorph(
  campaignId: string,
  characterId: string,
  beast: MonsterContent,
  dc: number,
): NewRollRequest {
  return {
    campaignId,
    characterIds: [characterId],
    kind: "save",
    ability: "wisdom",
    dc,
    showDc: false,
    advantage: "normal",
    message: "An enemy casts Polymorph on you.",
    onFail: { transformation: { kind: "polymorph", form: beast.key, hp: beast.hp } },
  };
}
