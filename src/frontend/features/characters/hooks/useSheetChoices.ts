import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { errorMessage } from "@/lib/errorMessage";
import { decisionsOf, withDecision, type Build } from "@/lib/ruleset/build";
import {
  buildCharacter,
  type Decisions,
  type RulesetIndex,
} from "@/lib/ruleset/engine";
import { applySync } from "../lib/applySync";
import { planSync, type CharacterHoldings } from "../lib/buildSync";
import { planLevelSync } from "../lib/levelSync";
import { describeSync } from "../lib/describeSync";
import { characterBuild, loadHoldings } from "../lib/holdings";
import { inferDecisions, promptChoices } from "../lib/pendingChoices";
import type { CharacterWithScores } from "../types/character.types";

/**
 * The prompt's picks before and after the player's draft, the choices to
 * show, and the fixed grants missing from the sheet.
 */
function sheetView(
  ruleset: RulesetIndex,
  stored: Build,
  holdings: CharacterHoldings,
  draft: Decisions,
  subclass: string | null,
) {
  const before = buildCharacter(ruleset, stored.selection, stored.decisions);
  const selection = {
    ...stored.selection,
    subclass: stored.selection.subclass ?? subclass,
  };
  const after = buildCharacter(ruleset, selection, { ...stored.decisions, ...draft });
  // Keep a choice on screen once it's filled, and show sub-choices it opens.
  const open = new Set(promptChoices(before).map((c) => c.path));
  const had = new Set(before.choices.map((c) => c.path));
  const choices = after.choices.filter(
    (c) => open.has(c.path) || (!had.has(c.path) && promptChoices(after).includes(c)),
  );
  const missingPlan = planSync(before, ruleset, holdings);
  return {
    before,
    after,
    selection,
    choices,
    missing: describeSync(missingPlan, holdings),
    missingPlan,
  };
}

/**
 * The sheet's "Choices to make" (decision 0006): choices the build reached
 * but nobody made, a subclass due and not picked, and fixed grants missing
 * from the sheet. Characters made before builds have their existing picks
 * inferred from the sheet first, so only real gaps show.
 */
export function useSheetChoices(
  character: CharacterWithScores,
  ruleset: RulesetIndex,
  onChanged: () => void,
) {
  const [holdings, setHoldings] = useState<CharacterHoldings | null>(null);
  const [draft, setDraft] = useState<Decisions>({});
  const [subclass, setSubclass] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The build just written, used until the refreshed character carries it,
  // so nothing acts on the pre-save build in between.
  const [written, setWritten] = useState<Build | null>(null);

  const reload = useCallback(
    () =>
      loadHoldings(character.id).then(setHoldings, (e: unknown) => {
        setError(errorMessage(e));
      }),
    [character.id],
  );
  useEffect(() => {
    void reload();
  }, [reload]);

  const build = useMemo(
    () => written ?? characterBuild(ruleset, character),
    [written, ruleset, character],
  );
  const stored = useMemo(() => {
    if (!build || !holdings) return null;
    const legacy = character.build == null && !written;
    const decisions = legacy
      ? inferDecisions(ruleset, build.selection, build.decisions, holdings)
      : build.decisions;
    return { ...build, decisions };
  }, [ruleset, build, holdings, character.build, written]);

  const cls = build ? ruleset.get("class", build.selection.class) : undefined;
  const askSubclass =
    !!cls &&
    !!build &&
    !build.selection.subclass &&
    character.level >= cls.subclassLevel;

  const view = useMemo(
    () => stored && holdings && sheetView(ruleset, stored, holdings, draft, subclass),
    [ruleset, stored, holdings, draft, subclass],
  );

  async function run(work: () => Promise<Build | null>) {
    setBusy(true);
    setError(null);
    try {
      const next = await work();
      if (next) setWritten(next);
      setDraft({});
      setSubclass(null);
      // Fresh holdings before the buttons come back, so nothing is added twice.
      await reload();
      onChanged();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  /** Stores the picks and writes only what they add. */
  const save = () =>
    run(async () => {
      if (!view || !stored || !holdings) return null;
      const next = {
        ...stored,
        selection: view.selection,
        decisions: decisionsOf(view.after),
      };
      const name = subclass ? (ruleset.get("subclass", subclass)?.name ?? null) : null;
      const { error: e } = await supabase
        .from("characters")
        .update({ build: next, subclass: name ?? character.subclass })
        .eq("id", character.id);
      if (e) throw e;
      await applySync(
        character.id,
        planLevelSync(view.before, view.after, ruleset, holdings),
      );
      return next;
    });

  /** The player's explicit go-ahead to add fixed grants the sheet lacks. */
  const applyMissing = () =>
    run(async () => {
      if (!view || !stored) return null;
      const next = { ...stored, decisions: decisionsOf(view.before) };
      const { error: e } = await supabase
        .from("characters")
        .update({ build: next })
        .eq("id", character.id);
      if (e) throw e;
      await applySync(character.id, view.missingPlan);
      return next;
    });

  const unsaved = Object.keys(draft).length > 0 || subclass !== null;
  return {
    ready: !!view,
    classKey: build?.selection.class ?? "",
    askSubclass,
    subclass,
    setSubclass,
    choices: view?.choices ?? [],
    onChoice: (path: string, values: string[]) =>
      setDraft((d) => withDecision(d, path, values)),
    missing: view?.missing ?? [],
    unsaved,
    save,
    applyMissing,
    busy,
    error,
  };
}
