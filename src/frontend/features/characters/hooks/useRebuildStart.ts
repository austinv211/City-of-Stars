import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { useAuth } from "@/core/context/AuthContext";
import { rebuildStart } from "../lib/rebuildCharacter";
import type { WizardAction } from "../types/character.types";
import { useCharacter } from "./useCharacter";

/**
 * `/characters/new?from=<id>` (decision 0011): once the owner's character
 * loads, start the creator from it. Anyone else gets a fresh creator.
 */
export function useRebuildStart(dispatch: React.Dispatch<WizardAction>) {
  const [params] = useSearchParams();
  const fromId = params.get("from") ?? undefined;
  const { user } = useAuth();
  const { character, loading } = useCharacter(fromId);
  const started = useRef(false);

  useEffect(() => {
    if (started.current || !character || character.owner_id !== user?.id) return;
    started.current = true;
    dispatch({ type: "START", state: rebuildStart(character) });
  }, [character, user?.id, dispatch]);

  return { loading: !!fromId && loading };
}
