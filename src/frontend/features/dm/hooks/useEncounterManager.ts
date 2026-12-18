import { supabase } from "@/lib/supabase";
import { useCampaign } from "@/core/context/CampaignContext";
import { useAuth } from "@/core/context/AuthContext";
import type { Encounter } from "@/features/encounter/types/encounter.types";
import {
  addParty,
  endOtherEncounters,
  markStarted,
  saveChangedStartingHp,
} from "../lib/encounterStart";
import {
  npcInsertRow,
  rowToNpc,
  type NpcDraft,
  type ParticipantRow,
  type PartyEntry,
} from "../lib/npcRows";
import { useCampaignEncounters } from "./useCampaignEncounters";

export type { NpcDraft, PartyEntry } from "../lib/npcRows";

async function templateRows(templateId: string) {
  const { data } = await supabase
    .from("encounter_participants")
    .select("*")
    .eq("encounter_id", templateId)
    .eq("is_player", false)
    .order("initiative_order", { ascending: true });
  return (data ?? []) as ParticipantRow[];
}

async function insertNpcs(encounterId: string, npcs: NpcDraft[]) {
  if (npcs.length === 0) return;
  await supabase
    .from("encounter_participants")
    .insert(npcs.map((npc, idx) => npcInsertRow(encounterId, npc, idx)));
}

/** The DM's encounters: the list, templates, and creating, running and deleting them. */
export function useEncounterManager() {
  const { campaign, setCampaignEncounter } = useCampaign();
  const { user } = useAuth();
  const { encounters, setEncounters, loading, reload } = useCampaignEncounters(
    campaign?.id,
  );

  async function newEncounter(name: string | null, asTemplate: boolean) {
    if (!campaign || !user) return null;
    const { data, error } = await supabase
      .from("encounters")
      .insert({
        campaign_id: campaign.id,
        name,
        status: "pending",
        created_by: user.id,
        is_template: asTemplate,
      })
      .select()
      .single<Encounter>();
    return error ? null : data;
  }

  async function createEncounter(
    name: string,
    npcs: NpcDraft[],
    opts?: { asTemplate?: boolean },
  ): Promise<Encounter | null> {
    const encounter = await newEncounter(name, opts?.asTemplate ?? false);
    if (!encounter) return null;
    await insertNpcs(encounter.id, npcs);
    await reload();
    return encounter;
  }

  /** A template's NPC roster, back in editable form. */
  async function getTemplateNpcs(templateId: string): Promise<NpcDraft[]> {
    return (await templateRows(templateId)).map(rowToNpc);
  }

  /** Renames a template and replaces its NPC roster. */
  async function updateTemplate(templateId: string, name: string, npcs: NpcDraft[]) {
    await supabase.from("encounters").update({ name }).eq("id", templateId);
    await supabase
      .from("encounter_participants")
      .delete()
      .eq("encounter_id", templateId)
      .eq("is_player", false);
    await insertNpcs(templateId, npcs);
    await reload();
  }

  async function startEncounter(encounterId: string, party: PartyEntry[]) {
    if (campaign) await endOtherEncounters(campaign.id, encounterId);
    await addParty(encounterId, party);
    await saveChangedStartingHp(party);
    await markStarted(encounterId);
    // The encounter page sees it at once, without waiting for realtime.
    if (campaign) setCampaignEncounter(campaign.id, encounterId);
    await reload();
  }

  /**
   * Copies a template into a fresh encounter (HP reset to max, transient
   * state cleared), adds the party and starts it. Returns the run's id.
   */
  async function runTemplate(
    template: Encounter,
    party: PartyEntry[],
  ): Promise<string | null> {
    const run = await newEncounter(template.name, false);
    if (!run) return null;
    await insertNpcs(run.id, (await templateRows(template.id)).map(rowToNpc));
    await startEncounter(run.id, party);
    return run.id;
  }

  async function deleteEncounter(encounterId: string) {
    await supabase.from("encounters").delete().eq("id", encounterId);
    setEncounters((prev) => prev.filter((e) => e.id !== encounterId));
  }

  return {
    encounters,
    loading,
    createEncounter,
    updateTemplate,
    getTemplateNpcs,
    startEncounter,
    runTemplate,
    deleteEncounter,
    reload,
  };
}
