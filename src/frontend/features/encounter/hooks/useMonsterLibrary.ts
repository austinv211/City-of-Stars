import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { monsterLibraryRow } from "@/features/dm/lib/srdMonster";
import type { MonsterContent } from "@/lib/ruleset/schema";

export interface QuickMonster {
  name: string;
  hp: number;
  ac: number;
  default_initiative: number;
  description: string;
}

/** Writes to a campaign's monster library from the encounter picker. */
export function useMonsterLibrary(
  campaignId: string | undefined,
  onChange: () => void,
) {
  const [busy, setBusy] = useState<string | null>(null);

  async function run(label: string, write: () => PromiseLike<unknown>) {
    setBusy(label);
    await write();
    setBusy(null);
    onChange();
  }

  return {
    /** What's being written: a monster's key, "custom", or null. */
    busy,
    /** A 2024 stat block, copied whole: the library keeps it even if the content changes. */
    saveSrd: (m: MonsterContent) =>
      campaignId &&
      run(m.key, () =>
        supabase
          .from("custom_monsters")
          .insert({ campaign_id: campaignId, ...monsterLibraryRow(m) }),
      ),
    addCustom: (m: QuickMonster) =>
      campaignId &&
      run("custom", () =>
        supabase.from("custom_monsters").insert({
          campaign_id: campaignId,
          ...m,
          name: m.name.trim(),
          description: m.description.trim() || null,
        }),
      ),
    remove: (id: string) =>
      run(id, () => supabase.from("custom_monsters").delete().eq("id", id)),
  };
}
