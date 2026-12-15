import { useMechanics } from "@/core/hooks/useMechanics";
import { supabase } from "@/lib/supabase";
import type { AbilityFields, MeterFields } from "../lib/drafts";
import type { TriggerFields } from "../lib/triggerDraft";

export type MechanicKind = "meter" | "ability" | "trigger";

const TABLE = {
  meter: "campaign_meters",
  ability: "campaign_abilities",
  trigger: "mechanic_triggers",
} as const;

async function must(p: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await p;
  if (error) throw new Error(error.message);
}

/**
 * The DM's edits to a campaign's mechanics (R1, R6). Writes go straight to
 * the tables, which only the DM may write (RLS); the lists reload live.
 */
export function useMechanicsEditor(campaignId: string) {
  const m = useMechanics(campaignId);
  const rows = { meter: m.meters, ability: m.abilities, trigger: m.triggers };
  const nextPosition = (kind: MechanicKind) =>
    rows[kind].reduce((top, r) => Math.max(top, r.position + 1), 0);

  async function save(
    kind: MechanicKind,
    fields: MeterFields | AbilityFields | TriggerFields,
    id?: string,
  ) {
    await must(
      id
        ? supabase.from(TABLE[kind]).update(fields).eq("id", id)
        : supabase
            .from(TABLE[kind])
            .insert({
              ...fields,
              campaign_id: campaignId,
              position: nextPosition(kind),
            }),
    );
    m.reload();
  }

  async function setEnabled(kind: MechanicKind, id: string, enabled: boolean) {
    await must(supabase.from(TABLE[kind]).update({ enabled }).eq("id", id));
    m.reload();
  }

  /** Swaps a row with its neighbour above (-1) or below (+1). */
  async function move(kind: MechanicKind, index: number, dir: -1 | 1) {
    const list = rows[kind];
    const a = list.at(index);
    const b = list.at(index + dir);
    if (!a || !b || index + dir < 0) return;
    await must(
      supabase.from(TABLE[kind]).update({ position: b.position }).eq("id", a.id),
    );
    await must(
      supabase
        .from(TABLE[kind])
        .update({ position: a.position === b.position ? a.position + dir : a.position })
        .eq("id", b.id),
    );
    m.reload();
  }

  async function remove(kind: MechanicKind, id: string) {
    await must(supabase.from(TABLE[kind]).delete().eq("id", id));
    m.reload();
  }

  /** The empty state's example (R1): a party clock that ticks each long rest. */
  async function addExample() {
    const { data, error } = await supabase
      .from("campaign_meters")
      .insert({
        campaign_id: campaignId,
        scope: "party",
        name: "Doom Clock",
        description: "Ticks up after every long rest. At 6, the ritual completes.",
        color: "rose",
        min_value: 0,
        max_value: 6,
        start_value: 0,
        position: nextPosition("meter"),
      })
      .select("id")
      .single<{ id: string }>();
    if (error) throw new Error(error.message);
    await must(
      supabase.from("mechanic_triggers").insert([
        {
          campaign_id: campaignId,
          event_kind: "long_rest",
          effect: "add",
          amount: "1",
          target: "party",
          target_meter_id: data.id,
          position: 0,
        },
        {
          campaign_id: campaignId,
          event_kind: "meter_reaches",
          event_meter_id: data.id,
          event_value: 6,
          effect: "notify",
          message: "The ritual completes.",
          target: "party",
          position: 1,
        },
      ]),
    );
    m.reload();
  }

  return { ...m, save, setEnabled, move, remove, addExample };
}
