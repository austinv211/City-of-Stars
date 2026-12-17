import type { ComponentType } from "react";
import {
  CONTRACT_VERSION,
  type AddOn,
  type HookContext,
  type HookName,
  type RestContext,
  type SettingsSchema,
  type SlotName,
  type SlotProps,
} from "./contract";

/** R9: only add-ons built for this contract version can run. */
export function isSupported(addon: AddOn): boolean {
  return addon.contractVersion === CONTRACT_VERSION;
}

/** R8: stored data, moved forward to the add-on's version when it's older. */
export function readData(
  addon: Pick<AddOn, "version" | "migrate">,
  row: { data: unknown; data_version: number },
): unknown {
  if (row.data_version >= addon.version || !addon.migrate) return row.data;
  return addon.migrate(row.data, row.data_version);
}

/** The DM's stored settings, with the schema's defaults for anything unset. */
export function withDefaults(
  schema: SettingsSchema | undefined,
  stored: Record<string, unknown>,
): Record<string, unknown> {
  const defaults = Object.fromEntries(
    Object.entries(schema ?? {}).map(([key, field]) => [key, field.default]),
  );
  return { ...defaults, ...stored };
}

export function collectSlots<K extends SlotName>(
  addons: AddOn[],
  name: K,
): { id: string; Component: ComponentType<SlotProps[K]> }[] {
  return addons.flatMap((addon) => {
    const Component = addon.slots?.[name];
    return Component ? [{ id: addon.id, Component }] : [];
  });
}

/** Calls each add-on's hook in turn; a failing one is logged, not fatal (R9). */
export async function runHook<K extends HookName>(
  addons: AddOn[],
  name: K,
  ctx: HookContext[K],
): Promise<void> {
  for (const addon of addons) {
    const hook = addon.hooks?.[name] as
      ((c: HookContext[K]) => void | Promise<void>) | undefined;
    if (!hook) continue;
    try {
      await hook(ctx);
    } catch (error) {
      console.warn(`Add-on ${addon.id}: ${name} failed`, error);
    }
  }
}

/** Whether the meter's add-on lets it show for this character (decision 0087). */
export function meterShown(
  addons: readonly AddOn[],
  meter: { addon_id: string | null; addon_key: string | null },
  character: { class: string | null },
): boolean {
  const owner = addons.find((a) => a.id === meter.addon_id);
  if (!owner?.showsMeter || !meter.addon_key) return true;
  return owner.showsMeter(meter.addon_key, character);
}

/** Whether one of the add-ons draws this meter itself (decision 0079). */
export function drawnByAddOn(
  addons: readonly AddOn[],
  meter: { addon_id: string | null; addon_key: string | null },
): boolean {
  return addons.some(
    (a) => a.id === meter.addon_id && !!meter.addon_key && !!a.drawsMeters?.includes(meter.addon_key),
  );
}

/**
 * The first add-on's reason a character's rests restore no HP or Hit Dice,
 * or null (decision 0079). A hook that fails is skipped, so a broken add-on
 * never stops a rest.
 */
export async function restLimit(
  addons: readonly AddOn[],
  ctx: { campaignId: string; characterId: string },
): Promise<string | null> {
  for (const addon of addons) {
    try {
      const reason = await addon.hooks?.restLimit?.(ctx);
      if (reason) return reason;
    } catch (error) {
      console.warn(`Add-on ${addon.id}: restLimit failed`, error);
    }
  }
  return null;
}

/**
 * The first add-on that plays its own scene for this rest, or null
 * (decision 0085). A claim that fails counts as no, so a broken add-on
 * never takes another's scene away.
 */
export async function restSceneBy(
  addons: readonly AddOn[],
  ctx: RestContext,
): Promise<string | null> {
  for (const addon of addons) {
    try {
      if (await addon.hooks?.claimsRestScene?.(ctx)) return addon.id;
    } catch (error) {
      console.warn(`Add-on ${addon.id}: claimsRestScene failed`, error);
    }
  }
  return null;
}

/**
 * Tells each add-on about a character the creator just inserted, with the
 * choice it kept in the creator step, if any (decision 0079).
 */
export async function runCreatedHooks(
  addons: readonly AddOn[],
  ctx: { campaignId: string; characterId: string },
  choices: Readonly<Record<string, unknown>>,
): Promise<void> {
  for (const addon of addons) {
    try {
      await addon.hooks?.onCharacterCreated?.({ ...ctx, choice: choices[addon.id] });
    } catch (error) {
      console.warn(`Add-on ${addon.id}: onCharacterCreated failed`, error);
    }
  }
}
