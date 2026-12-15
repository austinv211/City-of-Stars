import { Radio, Swords, Trash2 } from "lucide-react";
import { Badge } from "@/core/components/ui/badge";
import { Button } from "@/core/components/ui/button";
import { RichText } from "@/core/components/RichText";
import { cn } from "@/lib/utils";
import type { DmCampaign } from "../hooks/useDmCampaigns";

/** One campaign in the DM's list: switch to it, or delete it if theirs. */
export function DmCampaignCard({
  campaign,
  active,
  hasEncounter,
  canDelete,
  onSwitch,
  onDelete,
}: {
  campaign: DmCampaign;
  active: boolean;
  hasEncounter: boolean;
  canDelete: boolean;
  onSwitch: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border p-4 transition-colors",
        active ? "border-primary/40 bg-primary/10" : "bg-card hover:bg-muted/30",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold">{campaign.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Session {campaign.current_session}
          </p>
          {campaign.description && (
            <RichText size="xs" clamp={1} className="mt-0.5 text-muted-foreground">
              {campaign.description}
            </RichText>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {hasEncounter && (
            <div className="flex items-center gap-1 text-[11px] font-medium text-success">
              <Swords className="h-3 w-3" />
              <span>Encounter</span>
            </div>
          )}
          {canDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-destructive"
              onClick={onDelete}
              aria-label={`Delete ${campaign.name}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
      <div className="mt-3">
        {active ? (
          <Badge variant="secondary" className="text-[10px]">
            Active
          </Badge>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={onSwitch}
          >
            <Radio className="mr-1 h-3 w-3" />
            Switch
          </Button>
        )}
      </div>
    </div>
  );
}
