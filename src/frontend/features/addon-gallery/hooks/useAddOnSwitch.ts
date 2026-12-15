import { useState } from "react";
import { toast } from "sonner";
import { isSupported } from "@/core/addons/addons";
import type { AddOnEntry } from "@/core/addons/contract";
import { disableAddOn, enableAddOn } from "@/core/lib/addonsApi";

/**
 * Switches an add-on on or off for a campaign (R4). Switching on loads the
 * module for its mechanics bundle; an unsupported one is refused (R9).
 */
export function useAddOnSwitch(campaignId: string | undefined, reload: () => void) {
  const [busy, setBusy] = useState<string | null>(null);

  async function toggle(entry: AddOnEntry, on: boolean) {
    if (!campaignId || busy) return;
    const { id, name } = entry.listing;
    setBusy(id);
    try {
      if (on) {
        await disableAddOn(campaignId, id);
        toast.success(`${name} is off. Its data is kept.`);
      } else {
        const addon = (await entry.load?.())?.default;
        if (!addon || !isSupported(addon)) {
          toast.error(`${name} needs an app update first.`);
          return;
        }
        await enableAddOn(campaignId, id, addon.mechanics);
        toast.success(`${name} is on.`);
      }
      reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That didn't go through.");
    } finally {
      setBusy(null);
    }
  }

  return { busy, toggle };
}
