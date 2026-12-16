import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { knownFormKeys } from "@/features/characters/lib/wildShapeRules";
import { useFormBlocks } from "@/features/characters/hooks/useFormBlocks";
import { grantedForms, useAddOnForms } from "@/core/addons/addOnForms";

/** A form a character knows, by key and display name. */
export interface KnownForm {
  key: string;
  name: string;
}

/**
 * The forms' display names from the ruleset, by key; hybrids say so
 * (decision 0061). Beasts are always known; pass any other keys you'll name
 * (an ultimate form) so their blocks are read.
 */
export function useFormNames(
  keys: readonly (string | null | undefined)[] = [],
): (key: string) => string {
  return useFormBlocks(keys).label;
}

/**
 * The Wild Shape forms a character knows: their picks (decision 0058) and
 * any an add-on's DM granted (decision 0064).
 */
export function useKnownForms(characterId: string): KnownForm[] {
  const [picked, setKeys] = useState<string[]>([]);
  const addOnForms = useAddOnForms();
  const keys = useMemo(
    () => [...new Set([...picked, ...grantedForms(addOnForms, characterId, "form")])],
    [picked, addOnForms, characterId],
  );
  const nameOf = useFormNames();
  useEffect(() => {
    let live = true;
    void supabase
      .from("characters")
      .select("build")
      .eq("id", characterId)
      .maybeSingle()
      .then(({ data }) => {
        if (live) setKeys(knownFormKeys(data?.build));
      });
    return () => {
      live = false;
    };
  }, [characterId]);
  return useMemo(() => keys.map((key) => ({ key, name: nameOf(key) })), [keys, nameOf]);
}

const TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
const MAX_BYTES = 5 * 1024 * 1024;

/** Why a picture can't be used, or null. Matches the bucket's own limits. */
export function imageProblem(file: File): string | null {
  if (!(file.type in TYPES)) return "Use a PNG, JPEG or WebP picture.";
  if (file.size > MAX_BYTES) return "That picture is over 5 MB.";
  return null;
}

/**
 * Uploads a picture for a character, as the sheet's portraits are stored
 * (under the uploader's id), and returns its public URL. Each upload gets
 * its own name so browsers never show a cached old picture.
 */
export async function uploadCharacterImage(
  characterId: string,
  label: string,
  file: File,
): Promise<string> {
  const problem = imageProblem(file);
  if (problem) throw new Error(problem);
  // The local session, as the app's own uploads use; Storage checks the
  // token itself, so no round trip to the auth server is needed.
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) throw new Error("Sign in to upload a picture.");
  const path = `${user.id}/${characterId}/${label}-${String(Date.now())}.${TYPES[file.type]}`;
  const bucket = supabase.storage.from("character-portraits");
  const { error } = await bucket.upload(path, file, { contentType: file.type });
  if (error) throw new Error(error.message);
  return bucket.getPublicUrl(path).data.publicUrl;
}
