import { supabase } from "@/lib/supabase";
import type { Json } from "@/types/database";
import { DND_COINS, type Currency, type Wallet } from "./currency";

/**
 * Reading and writing money (decision 0041). The database checks every
 * currency it stores, so a stored one is used as it is.
 */

export function asCurrency(stored: unknown): Currency {
  return (stored as Currency | null | undefined) ?? DND_COINS;
}

export function asWallet(stored: unknown): Wallet {
  return (stored as Wallet | null | undefined) ?? {};
}

/** The currency of a campaign, which may not be the one being viewed. */
export async function loadCampaignCurrency(campaignId: string): Promise<Currency> {
  const { data, error } = await supabase
    .from("campaigns")
    .select("currency")
    .eq("id", campaignId)
    .single<{ currency: Json }>();
  if (error) throw error;
  return asCurrency(data.currency);
}

/**
 * Sets a character's money, if it is still `expected`. When someone else
 * changed it first the database refuses (40001) and the caller reloads.
 */
export async function setMoney(
  characterId: string,
  expected: Wallet,
  next: Wallet,
): Promise<Wallet> {
  const { data, error } = await supabase
    .rpc("set_money", {
      p_character_id: characterId,
      p_expected: expected,
      p_next: next,
    })
    .overrideTypes<Json, { merge: false }>();
  if (error) throw error;
  return asWallet(data);
}
