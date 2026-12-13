import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { errorMessage } from "@/lib/errorMessage";
import { decisionsOf, withDecision, type Build } from "@/lib/ruleset/build";
import type { Decisions, RulesetIndex } from "@/lib/ruleset/engine";
import { applyChange } from "../lib/applyChange";
import { applySync } from "../lib/applySync";
import type { CharacterHoldings } from "../lib/buildSync";
import {
  listRemovals,
  planChange,
  type ChangePlan,
  type ListRemoval,
} from "../lib/changePlan";
import { describeChange } from "../lib/describeChange";
import { characterBuild, loadHoldings } from "../lib/holdings";
import { inferDecisions } from "../lib/pendingChoices";
import { unsavedPicks } from "../lib/sheetChoices";
import { useKeptValues } from "./useKeptValues";
import { sheetView } from "../lib/sheetView";
import { finalAbilityScores, type CharacterWithScores } from "../types/character.types";

const finalOf = (character: CharacterWithScores) => {
  const sc = character.ability_scores;
  return sc
    ? finalAbilityScores(sc, sc.background_bonus_primary, sc.background_bonus_secondary)
    : null;
};

/**
 * The stored build and what the sheet holds. A legacy character's picks are
 * inferred from its sheet; a just-written build stands in until the refreshed
 * character carries it, so nothing acts on the pre-save build in between.
 */
function useStoredBuild(
  character: CharacterWithScores,
  ruleset: RulesetIndex,
  onError: (message: string) => void,
) {
  const [holdings, setHoldings] = useState<CharacterHoldings | null>(null);
  const [written, setWritten] = useState<Build | null>(null);
  const reload = useCallback(
    () =>
      loadHoldings(character.id).then(setHoldings, (e: unknown) => {
        onError(errorMessage(e));
      }),
    [character.id, onError],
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
  return { holdings, reload, build, stored, setWritten, askSubclass };
}

/** What the change takes off, unticked, then what the player kept (decision 0022). */
function removalsOf(
  plan: ChangePlan | null,
  holdings: CharacterHoldings | null,
  kept: ListRemoval[],
) {
  const off = plan && holdings ? listRemovals(plan, holdings) : [];
  return [
    ...off.map((r) => ({ ...r, kept: false })),
    ...kept.map((r) => ({ ...r, kept: true })),
  ];
}

/**
 * The sheet's picks (decisions 0006, 0015–0017): one draft shared by the
 * feature rows, the "Choices to make" prompt and the pinned edit bar.
 * Characters made before builds have their existing picks inferred from the
 * sheet first, so only real gaps show.
 */
export function useSheetChoices(
  character: CharacterWithScores,
  ruleset: RulesetIndex,
  onChanged: () => void,
) {
  const [draft, setDraft] = useState<Decisions>({});
  const [subclass, setSubclass] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keep = useKeptValues();
  const { holdings, reload, build, stored, setWritten, askSubclass } = useStoredBuild(
    character,
    ruleset,
    setError,
  );

  const view = useMemo(
    () => stored && holdings && sheetView(ruleset, stored, holdings, draft, subclass),
    [ruleset, stored, holdings, draft, subclass],
  );

  const final = useMemo(() => finalOf(character), [character]);
  const unsaved =
    (stored ? unsavedPicks(draft, stored.decisions) : 0) + (subclass ? 1 : 0);
  const plan = useMemo(() => {
    if (!view || !holdings || !final || unsaved === 0) return null;
    const { before, after } = view;
    return planChange({
      before,
      after,
      ruleset,
      holdings,
      final,
      level: character.level,
      keep: keep.keys,
    });
  }, [view, holdings, final, unsaved, ruleset, character.level, keep.keys]);

  /** Resolves true once the work is written, false when it failed (shown as `error`). */
  async function run(work: () => Promise<Build | null>): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const next = await work();
      if (next) setWritten(next);
      setDraft({});
      setSubclass(null);
      keep.clear();
      // Fresh holdings before the buttons come back, so nothing is added twice.
      await reload();
      onChanged();
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  /** Stores the picks; takes off what old picks gave and writes what new ones add. */
  const save = () =>
    run(async () => {
      if (!view || !stored || !plan) return null;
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
      await applyChange(character.id, plan, {
        scores: character.ability_scores,
        hpMax: character.hp_max ?? 0,
        hpCurrent: character.hp_current ?? 0,
      });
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

  return {
    ready: !!view,
    classKey: build?.selection.class ?? "",
    askSubclass,
    subclass,
    setSubclass,
    /** Open choices, for the prompt. */
    choices: view?.choices ?? [],
    /** Every choice the sheet shows, placed in rows and groups. */
    placed: view?.placed ?? null,
    abilityTotals: final ?? undefined,
    onChoice: (path: string, values: string[]) =>
      setDraft((d) => withDecision(d, path, values)),
    missing: view?.missing ?? [],
    unsaved,
    preview:
      plan && final
        ? describeChange(plan, { final, hpMax: character.hp_max ?? 0 })
        : [],
    save,
    /** List values the change takes off, and those the player kept. */
    removals: removalsOf(plan, holdings, keep.kept),
    toggleKeep: keep.toggle,
    discard: () => {
      setDraft({});
      setSubclass(null);
      keep.clear();
    },
    applyMissing,
    busy,
    error,
  };
}

export type SheetChoices = ReturnType<typeof useSheetChoices>;
