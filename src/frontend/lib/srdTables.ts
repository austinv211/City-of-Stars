/**
 * Reads the SRD reference tables in our database (srd_spells, srd_feats,
 * srd_feature_details, srd_rules) for the Rules lookup. Parsed from the
 * 2024 SRD by scripts/parse-srd.mjs. The app makes no requests to outside
 * rules sites (decision 0012).
 */
import { supabase } from "@/lib/supabase";

export interface SrdSpell {
  index: string;
  name: string;
  level: number;
  school: string | null;
  casting_time: string | null;
  range_text: string | null;
  components: string[] | null;
  duration: string | null;
  concentration: boolean;
  ritual: boolean;
  description: string | null;
  damage_type: string | null;
  damage_dice: string | null;
  classes: string[] | null;
  attack_type: string | null;
}

export interface SrdFeat {
  index: string;
  name: string;
  category: string | null;
  prerequisite: string | null;
  description: string;
}

export interface SrdFeatureDetail {
  class_name: string;
  feature_name: string;
  level: number | null;
  description: string;
}

export interface SrdRule {
  id: string;
  category: string;
  title: string;
  content: string;
}

/** All local SRD spells, ordered by level then name (for browse/reference). */
export async function getAllLocalSpells(): Promise<SrdSpell[]> {
  try {
    const { data } = await supabase
      .from("srd_spells")
      .select("*")
      .order("level", { ascending: true })
      .order("name", { ascending: true });
    return (data as SrdSpell[] | null) ?? [];
  } catch {
    return [];
  }
}

/** Get all feats from local SRD DB. Falls back to empty array. */
export async function getLocalFeats(): Promise<SrdFeat[]> {
  try {
    const { data } = await supabase
      .from("srd_feats")
      .select("*")
      .order("name", { ascending: true });
    return (data as SrdFeat[] | null) ?? [];
  } catch {
    return [];
  }
}

export async function getClassFeatureDetails(
  className: string,
): Promise<SrdFeatureDetail[]> {
  try {
    const { data } = await supabase
      .from("srd_feature_details")
      .select("class_name, feature_name, level, description")
      .ilike("class_name", className)
      .order("level", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export async function searchRulesGlossary(query: string): Promise<SrdRule[]> {
  if (!query.trim()) return [];
  try {
    const { data } = await supabase
      .from("srd_rules")
      .select("id, category, title, content")
      .or(`title.ilike.%${query.trim()}%,content.ilike.%${query.trim()}%`)
      .order("title", { ascending: true })
      .limit(25);
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getRulesGlossaryByCategory(
  category?: string,
): Promise<SrdRule[]> {
  try {
    let q = supabase
      .from("srd_rules")
      .select("id, category, title, content")
      .order("title", { ascending: true });
    if (category) q = q.eq("category", category);
    const { data } = await q;
    return data ?? [];
  } catch {
    return [];
  }
}

/** The rules glossary entry with exactly this title (any case), e.g. "Dodge". */
export async function getRuleByTitle(title: string): Promise<SrdRule | null> {
  const { data } = await supabase
    .from("srd_rules")
    .select("id, category, title, content")
    .ilike("title", title.trim())
    .limit(1)
    .maybeSingle();
  return data;
}
