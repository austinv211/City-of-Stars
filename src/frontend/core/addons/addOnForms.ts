import { useMemo } from "react";
import type { CampaignAddOnRow } from "@/core/lib/addonsApi";
import { readData } from "./addons";
import { useCurrentAddOns } from "./addOnsState";
import type { AddOn, AddOnForm } from "./contract";

const isForm = (f: AddOnForm) => f.key.length > 0 && !!f.block.name;

/** One add-on's forms; nothing when its data can't be read (decision 0064). */
function formsOf(module: AddOn, row: CampaignAddOnRow): readonly AddOnForm[] {
  if (!module.forms) return [];
  try {
    const forms = module.forms(readData(module, row));
    return forms.every(isForm) ? forms : [];
  } catch (e) {
    console.warn(`Add-on ${module.id} forms unreadable`, e);
    return [];
  }
}

/** The forms of every add-on switched on, from its campaign data. */
export function collectAddOnForms(
  modules: readonly AddOn[],
  rows: readonly CampaignAddOnRow[],
): AddOnForm[] {
  return rows
    .filter((r) => r.enabled)
    .flatMap((r) => {
      const module = modules.find((m) => m.id === r.addon_id);
      return module ? formsOf(module, r) : [];
    });
}

/** The keys of one kind of form granted to a character. */
export function grantedForms(
  forms: readonly AddOnForm[],
  characterId: string,
  kind: AddOnForm["kind"],
): string[] {
  return forms
    .filter((f) => f.kind === kind && f.granted.includes(characterId))
    .map((f) => f.key);
}

/** The current campaign's add-on forms. */
export function useAddOnForms(): AddOnForm[] {
  const { modules, rows } = useCurrentAddOns();
  return useMemo(() => collectAddOnForms(modules, rows), [modules, rows]);
}
