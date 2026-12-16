import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Tables } from "@/types/database";

export type AuditEntry = Pick<
  Tables<"character_audit_log">,
  "id" | "field_name" | "old_value" | "new_value" | "changed_at" | "cause"
>;

/** A character's last 50 changes, newest first. */
export function useAuditLog(characterId: string) {
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);
  useEffect(() => {
    let live = true;
    void supabase
      .from("character_audit_log")
      .select("id, field_name, old_value, new_value, changed_at, cause")
      .eq("character_id", characterId)
      .order("changed_at", { ascending: false })
      .limit(50)
      .overrideTypes<AuditEntry[], { merge: false }>()
      .then(({ data }) => {
        if (live) setEntries(data ?? []);
      });
    return () => {
      live = false;
    };
  }, [characterId]);
  return entries;
}
