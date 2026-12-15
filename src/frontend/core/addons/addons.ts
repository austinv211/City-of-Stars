import type { ComponentType } from "react";
import {
  CONTRACT_VERSION,
  type AddOn,
  type HookContext,
  type HookName,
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
  addon: AddOn,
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
    const Component = addon.slots?.[name] as ComponentType<SlotProps[K]> | undefined;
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
    const hook = addon.hooks?.[name] as ((c: HookContext[K]) => void | Promise<void>) | undefined;
    if (!hook) continue;
    try {
      await hook(ctx);
    } catch (error) {
      console.warn(`Add-on ${addon.id}: ${name} failed`, error);
    }
  }
}
