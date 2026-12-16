import { toast } from "sonner";
import { useAddOnRegistry, useCurrentAddOns } from "@/core/addons/addOnsState";
import type { Trigger } from "@/core/lib/mechanics";
import { triggerSentence } from "../lib/triggerSentence";
import type { MechanicKind, useMechanicsEditor } from "./useMechanicsEditor";

type Editor = ReturnType<typeof useMechanicsEditor>;

export interface Deleting {
  kind: MechanicKind;
  id: string;
  name: string;
}

/**
 * What each row on the Mechanics page needs: names, the trigger sentence,
 * and the row's handlers. A row from an add-on that's on is locked
 * (add-on base R5).
 */
export function useMechanicRows(ed: Editor, onDelete: (d: Deleting) => void) {
  const registry = useAddOnRegistry();
  const addOns = useCurrentAddOns();
  const meterName = (id: string | null) =>
    ed.meters.find((m) => m.id === id)?.name ?? "a meter";
  const sentence = (t: Trigger) =>
    triggerSentence(t, {
      meter: meterName,
      ability: (id) => ed.abilities.find((a) => a.id === id)?.name ?? "an ability",
    })
      .map((p) => p.text)
      .join(" ");
  const run = (p: Promise<void>) =>
    void p.catch(() => toast.error("That didn't save. Try again."));
  const owner = (addonId: string | null) =>
    addonId
      ? {
          owner:
            registry.find((e) => e.listing.id === addonId)?.listing.name ?? addonId,
          locked: addOns.rows.some((r) => r.addon_id === addonId && r.enabled),
        }
      : {};
  const row = (
    kind: MechanicKind,
    item: { id: string; enabled: boolean; addon_id: string | null },
    name: string,
    i: number,
    count: number,
  ) => ({
    title: name,
    ...owner(item.addon_id),
    enabled: item.enabled,
    first: i === 0,
    last: i === count - 1,
    onToggle: () => run(ed.setEnabled(kind, item.id, !item.enabled)),
    onMove: (dir: -1 | 1) => run(ed.move(kind, i, dir)),
    onDelete: () => onDelete({ kind, id: item.id, name }),
  });
  return { meterName, sentence, run, row };
}
