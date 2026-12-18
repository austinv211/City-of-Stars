import { toast } from "sonner";
import { withDefaults } from "@/core/addons/addons";
import { AddOnSlotView } from "@/core/addons/AddOnSlot";
import type { AddOn } from "@/core/addons/contract";
import { saveAddOnSettings } from "@/core/lib/addonsApi";

/** The add-on's own settings form, in its card (R5). */
export function AddOnSettings({
  campaignId,
  addon,
  name,
  stored,
  onSaved,
}: {
  campaignId: string;
  addon: AddOn;
  name: string;
  stored: Record<string, unknown>;
  /** Shows the saved value now, not when the realtime row arrives (#56). */
  onSaved: () => void;
}) {
  if (!addon.slots?.settings) return null;
  const settings = withDefaults(addon.settings, stored);
  const onChange = (next: Record<string, unknown>) =>
    void saveAddOnSettings(campaignId, addon.id, next).then(onSaved, (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "That didn't save."),
    );
  return (
    <section
      aria-label={`${name} settings`}
      className="space-y-2 border-t border-border pt-4"
    >
      <h3 className="text-xs uppercase tracking-[0.08em] text-muted-foreground">
        Settings
      </h3>
      <AddOnSlotView
        modules={[addon]}
        names={{ [addon.id]: name }}
        name="settings"
        props={{ campaignId, settings, onChange }}
      />
    </section>
  );
}
