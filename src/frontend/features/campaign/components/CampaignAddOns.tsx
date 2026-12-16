import { useState } from "react";
import { AddOnSlot } from "@/core/addons/AddOnSlot";
import { useAddOnRegistry, useCurrentAddOns } from "@/core/addons/addOnsState";
import { AddOnCard } from "@/core/components/addons/AddOnCard";
import { AddOnDetail } from "@/core/components/addons/AddOnDetail";

/**
 * The campaign's add-ons for players (R6; decision 0036): read-only cards,
 * each opening its full card, then any add-on's campaign panel.
 */
export function CampaignAddOns({
  campaignId,
  isDM,
}: {
  campaignId: string;
  isDM: boolean;
}) {
  const registry = useAddOnRegistry();
  const { rows } = useCurrentAddOns();
  const [openId, setOpenId] = useState<string | null>(null);
  const on = registry.filter((e) =>
    rows.some((r) => r.addon_id === e.listing.id && r.enabled),
  );
  if (on.length === 0) return null;
  const open = on.find((e) => e.listing.id === openId) ?? null;

  return (
    <section aria-labelledby="campaign-addons" className="space-y-3">
      <h2 id="campaign-addons" className="text-lg font-semibold">
        Add-ons in play
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {on.map((e) => (
          <AddOnCard
            key={e.listing.id}
            listing={e.listing}
            on
            onOpen={() => setOpenId(e.listing.id)}
          />
        ))}
      </div>
      <AddOnSlot name="campaignPanel" props={{ campaignId, isDM }} />
      <AddOnDetail listing={open?.listing ?? null} on onClose={() => setOpenId(null)} />
    </section>
  );
}
