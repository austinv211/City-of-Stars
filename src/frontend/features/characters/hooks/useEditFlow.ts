import { useState } from "react";
import { useSheetChoicesContext } from "../context/sheetDraft";
import { useUnsavedGuard } from "./useUnsavedGuard";

interface Pending {
  proceed: () => void;
  stay?: () => void;
}

/**
 * Finishing an edit (decision 0017): Done Editing and leaving the sheet both
 * ask first when picks are unsaved. `pending` is the step waiting on the
 * player's answer in the unsaved dialog.
 */
export function useEditFlow(isEditing: boolean, release: () => Promise<void>) {
  const sheet = useSheetChoicesContext();
  const unsaved = (sheet?.unsaved ?? 0) > 0;
  const [pending, setPending] = useState<Pending | null>(null);
  const ask = (proceed: () => void, stay?: () => void) => setPending({ proceed, stay });
  useUnsavedGuard(unsaved, ask);

  /** Runs `proceed` now, or after the player saves or discards. */
  const guarded = (proceed: () => void) => (unsaved ? ask(proceed) : proceed());
  return {
    sheet,
    /** The bar shows while editing, and for picks made in the prompt outside edit mode. */
    showBar: isEditing || unsaved,
    done: () => guarded(() => void release()),
    dialog: {
      open: pending !== null,
      onStay: () => {
        pending?.stay?.();
        setPending(null);
      },
      onLeave: () => {
        setPending(null);
        pending?.proceed();
      },
    },
  };
}
