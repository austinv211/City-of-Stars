import { Puzzle } from "lucide-react";
import type { AddOnListing } from "@/core/addons/contract";
import { Button } from "@/core/components/ui/button";
import type { AddOnNotice } from "@/core/lib/addonsApi";

/** One line per switch: "The DM turned on Crimson Thirst." (decision 0050). */
export function AddOnNotices({
  notices,
  listings,
  onDismiss,
}: {
  notices: AddOnNotice[];
  listings: AddOnListing[];
  onDismiss: () => void;
}) {
  if (notices.length === 0) return null;
  const name = (id: string) => listings.find((l) => l.id === id)?.name ?? "an add-on";
  return (
    <section aria-label="Add-on changes" className="space-y-2">
      <ul className="space-y-1.5">
        {notices.map((n) => (
          <li key={n.id} className="flex items-center gap-2 text-sm">
            <Puzzle aria-hidden="true" className="size-4 shrink-0 text-primary" />
            The DM turned {n.enabled ? "on" : "off"} {name(n.addon_id)}.
          </li>
        ))}
      </ul>
      <Button variant="outline" size="sm" className="min-h-11" onClick={onDismiss}>
        Got it
      </Button>
    </section>
  );
}
