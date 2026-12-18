import { useState } from "react";
import { AddOnSlot } from "@/core/addons/AddOnSlot";
import { useAddOnRegistry, useCurrentAddOns } from "@/core/addons/addOnsState";
import { AddOnCard } from "@/core/components/addons/AddOnCard";
import { AddOnDetail } from "@/core/components/addons/AddOnDetail";
import { useCampaign } from "@/core/context/CampaignContext";
import { AddOnSettings } from "../components/AddOnSettings";
import { useAddOnSwitch } from "../hooks/useAddOnSwitch";

/** The DM's add-on gallery (R3, R4, R5; decision 0050). */
export default function AddOnsPage() {
  const { campaign } = useCampaign();
  const registry = useAddOnRegistry();
  const current = useCurrentAddOns();
  const { busy, toggle } = useAddOnSwitch(campaign?.id, current.reload);
  const [openId, setOpenId] = useState<string | null>(null);

  const isOn = (id: string) => current.rows.some((r) => r.addon_id === id && r.enabled);
  const open = registry.find((e) => e.listing.id === openId) ?? null;
  const openModule = current.modules.find((m) => m.id === openId);
  const openRow = current.rows.find((r) => r.addon_id === openId);

  if (!campaign) {
    return (
      <p className="p-6 text-muted-foreground">Pick a campaign to see its add-ons.</p>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-semibold">Add-ons</h1>
        <p className="text-sm text-muted-foreground">
          Homebrew rule sets for this campaign. Players see which are on.
        </p>
      </header>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {registry.map((entry) => (
          <AddOnCard
            key={entry.listing.id}
            listing={entry.listing}
            on={isOn(entry.listing.id)}
            // Until the rows load every switch would read "off" (#55).
            busy={current.loading || busy === entry.listing.id}
            onOpen={() => setOpenId(entry.listing.id)}
            onToggle={() => void toggle(entry, isOn(entry.listing.id))}
          />
        ))}
      </div>
      {/* Add-ons switched on draw their DM panels here (Wild Forms' forms). */}
      <AddOnSlot name="campaignPanel" props={{ campaignId: campaign.id, isDM: true }} />
      <AddOnDetail
        listing={open?.listing ?? null}
        on={openId ? isOn(openId) : false}
        busy={current.loading || busy === openId}
        onToggle={open ? () => void toggle(open, isOn(open.listing.id)) : undefined}
        onClose={() => setOpenId(null)}
      >
        {openId && current.paused.includes(openId) && (
          <p role="status" className="text-sm text-destructive">
            Paused: this add-on needs an app update.
          </p>
        )}
        {open && openModule && (
          <AddOnSettings
            campaignId={campaign.id}
            addon={openModule}
            name={open.listing.name}
            stored={openRow?.settings ?? {}}
            onSaved={current.reload}
          />
        )}
      </AddOnDetail>
    </div>
  );
}
