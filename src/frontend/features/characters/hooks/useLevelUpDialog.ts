import { useState } from "react";

/**
 * The level-up wizard opens by itself for the owner when a level-up becomes
 * pending (on load, or live); closing it without finishing keeps it closed
 * until the pending flag changes again.
 */
export function useLevelUpDialog(pending: boolean, isOwn: boolean) {
  const [open, setOpen] = useState(pending && isOwn);
  const [seen, setSeen] = useState(pending);
  // Adjusting state while rendering, rather than in an effect, on a change.
  if (seen !== pending) {
    setSeen(pending);
    if (pending && isOwn) setOpen(true);
  }
  return { open, setOpen };
}
