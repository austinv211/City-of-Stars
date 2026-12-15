import { supabase } from "@/lib/supabase";
import type { Json } from "@/types/database";
import { DEFAULT_RULESET, decisionsOf, type Build } from "@/lib/ruleset/build";
import type { BuiltCharacter, RulesetIndex, Selection } from "@/lib/ruleset/engine";
import { abilityModifier } from "../types/character.types";
import { withBonuses } from "../types/wizard.types";
import type { AbilityName, AbilityScores } from "../types/character.types";
import type { WizardState } from "../types/wizard.types";
import { applySync } from "./applySync";
import { carriedColumns, openingWallet } from "./rebuildCharacter";
import { EMPTY_HOLDINGS, planSync } from "./buildSync";
import { nameOf } from "./grantLabels";
import { startingArmor } from "./armorClass";
import { sheetEffects } from "./sheetEffects";
import { equipmentCatalog, matchItem } from "./equipmentCatalog";
import { startingKit } from "./startingMoney";
import { loadCampaignCurrency, setMoney } from "@/core/lib/money";

/**
 * The steps of creating a character from the wizard, in order. The rules
 * engine (decision 0003) decides what the character gets; these write it.
 * useCharacterMutation owns sequencing, loading state and rollback.
 */

const BUCKET = "character-portraits";

export function wizardSelection(state: WizardState): Selection {
  return {
    species: state.species,
    background: state.background,
    class: state.characterClass,
    subclass: null,
    level: 1,
    backgroundAbilities: state.backgroundAbilities,
    baseScores: state.baseAbilityScores,
  };
}

/** Level 1: the full Hit Die, Constitution, and any flat bonuses (Tough, Dwarven Toughness). */
export function startingHitPoints(built: BuiltCharacter, constitution: number): number {
  return Math.max(
    1,
    built.hitDie + abilityModifier(constitution) + built.hpPerLevel + built.hpBonus,
  );
}

/** The wizard's portrait goes up before the character exists, under a temp name. */
export async function uploadTempPortrait(
  userId: string,
  file: File | null,
): Promise<string | null> {
  if (!file) return null;
  const ext = file.name.split(".").pop() ?? "jpg";
  const path = `${userId}/tmp-${String(Date.now())}.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { upsert: true });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** A player's first character becomes active; later ones start as drafts. */
async function hasActiveCharacter(
  campaignId: string,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("characters")
    .select("id")
    .eq("campaign_id", campaignId)
    .eq("owner_id", userId)
    .eq("status", "active")
    .maybeSingle();
  return !!data;
}

export interface NewCharacter {
  state: WizardState;
  ruleset: RulesetIndex;
  built: BuiltCharacter;
}

/**
 * The row keeps display names in species/class/background, as every other
 * screen reads them, and the build (decision 0009) the sheet rebuilds from.
 */
export async function insertCharacter(
  { state, ruleset, built }: NewCharacter,
  campaignId: string,
  userId: string,
  portraitUrl: string | null,
): Promise<string> {
  const activate = !(await hasActiveCharacter(campaignId, userId));
  const build: Build = {
    ruleset: DEFAULT_RULESET,
    selection: wizardSelection(state),
    decisions: decisionsOf(built),
  };
  const species = ruleset.get("species", state.species);
  const { data, error } = await supabase
    .from("characters")
    .insert({
      campaign_id: campaignId,
      owner_id: userId,
      name: state.name,
      species: nameOf(ruleset, "species", state.species),
      class: nameOf(ruleset, "class", state.characterClass),
      background: nameOf(ruleset, "background", state.background),
      subclass: null,
      level: 1,
      portrait_url: portraitUrl,
      status: activate ? "active" : "draft",
      is_locked: activate,
      backstory: state.backstory || null,
      alignment: state.alignment || null,
      ...carriedColumns(state),
      // "Small or Medium" species start Medium; the sheet can change it.
      size: species?.sizes.length === 1 ? species.sizes[0] : "Medium",
      build: build as unknown as Json,
    })
    .select("id")
    .single<{ id: string }>();
  if (error) throw error;
  return data.id;
}

/**
 * ability_scores keeps the base and a +2/+1 background split, and every
 * reader re-adds that split. Anything that split can't say (+1/+1/+1, feat
 * increases) is folded into the base instead, as level-up has always done.
 */
export function storedAbilityScores(state: WizardState, built: BuiltCharacter) {
  const entries = Object.entries(state.backgroundAbilities) as [AbilityName, number][];
  const primary = entries.find(([, v]) => v === 2)?.[0] ?? null;
  const secondary = primary ? (entries.find(([, v]) => v === 1)?.[0] ?? null) : null;
  const folded: Partial<Record<AbilityName, number>> = { ...built.abilityBonuses };
  if (primary) folded[primary] = (folded[primary] ?? 0) - 2;
  if (secondary) folded[secondary] = (folded[secondary] ?? 0) - 1;
  const scores: AbilityScores = withBonuses(state.baseAbilityScores, folded);
  return { scores, primary, secondary };
}

export async function applyScoresAndStats(
  { state, built }: NewCharacter,
  charId: string,
): Promise<void> {
  const final = withBonuses(state.baseAbilityScores, built.abilityBonuses);
  const hpMax = startingHitPoints(built, final.constitution);
  const { error: statsError } = await supabase
    .from("characters")
    .update({
      hp_max: hpMax,
      hp_current: hpMax,
      hit_dice_current: 1,
    })
    .eq("id", charId);
  if (statsError) throw statsError;

  const { scores, primary, secondary } = storedAbilityScores(state, built);
  const { error } = await supabase.from("ability_scores").insert({
    character_id: charId,
    ...scores,
    method: state.abilityScoreMethod,
    background_bonus_primary: primary,
    background_bonus_secondary: secondary,
  });
  if (error) throw error;
}

/** Proficiencies, features, spells, speed and senses, from the build. */
export async function applyGrants(
  { ruleset, built }: NewCharacter,
  charId: string,
): Promise<void> {
  await applySync(charId, planSync(built, ruleset, EMPTY_HOLDINGS));
}

/**
 * Starting equipment from the picked A/B options, with its armor put on and
 * the AC that gives. Each item gets its SRD weight and stats line, so
 * carrying capacity counts it. Starting gold goes into the wallet instead,
 * unless this is a rebuild, which keeps the original's money.
 */
export async function applyEquipment(
  { state, built, ruleset }: NewCharacter,
  charId: string,
  campaignId: string,
): Promise<void> {
  // Starting gold is money in the campaign's own currency, not an item (R15).
  const currency = await loadCampaignCurrency(campaignId);
  const { wallet: startingGold, items: totals } = startingKit(
    built.equipment,
    currency,
  );
  const wallet = openingWallet(state, startingGold);
  if (Object.keys(wallet).length > 0) await setMoney(charId, {}, wallet);
  const final = withBonuses(state.baseAbilityScores, built.abilityBonuses);
  const { equipped, ac } = startingArmor(
    [...totals.keys()],
    ruleset.all("armor"),
    final,
    state.characterClass,
    sheetEffects(built),
  );

  const { error: acError } = await supabase
    .from("characters")
    .update({ ac })
    .eq("id", charId);
  if (acError) throw acError;
  if (totals.size === 0) return;
  const catalog = equipmentCatalog(ruleset);
  const { error } = await supabase.from("character_inventory").insert(
    [...totals].map(([item_name, quantity]) => {
      const item = matchItem(catalog, item_name);
      return {
        character_id: charId,
        item_name,
        quantity,
        description: item?.summary ?? null,
        weight: item?.weight ?? null,
        is_equipped: equipped.includes(item_name),
      };
    }),
  );
  if (error) throw error;
}

/**
 * Move the temp portrait under the character's folder. Not worth failing the
 * whole creation over: on any error the portrait stays at its temp path.
 */
export async function finalizePortrait(
  userId: string,
  charId: string,
  file: File | null,
  tempUrl: string | null,
): Promise<void> {
  if (!file || !tempUrl) return;
  try {
    const ext = file.name.split(".").pop() ?? "jpg";
    const finalPath = `${userId}/${charId}/portrait-${String(Date.now())}.${ext}`;
    const tmpPath = tempUrl.split(`/${BUCKET}/`)[1];
    await supabase.storage.from(BUCKET).move(tmpPath, finalPath);
    const url = supabase.storage.from(BUCKET).getPublicUrl(finalPath).data.publicUrl;
    await supabase.from("characters").update({ portrait_url: url }).eq("id", charId);
  } catch {
    // The portrait stays at its temp path.
  }
}
