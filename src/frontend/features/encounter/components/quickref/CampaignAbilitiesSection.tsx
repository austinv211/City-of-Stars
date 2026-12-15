import { Badge } from "@/core/components/ui/badge";
import { Separator } from "@/core/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/core/components/ui/tooltip";
import { SLOT_LABELS, type Ability } from "@/core/lib/mechanics";
import type { SlotCategory } from "../../lib/encounterAbilities";
import { SectionLabel } from "./QuickRefParts";

const ORDER: SlotCategory[] = ["action", "bonus", "reaction"];

/** The campaign's own abilities this character can use, by slot (R8). */
export function CampaignAbilitiesSection({
  bySlot,
}: {
  bySlot: Partial<Record<SlotCategory, Ability[]>>;
}) {
  const slots = ORDER.filter((s) => (bySlot[s]?.length ?? 0) > 0);
  if (slots.length === 0) return null;
  return (
    <>
      <Separator />
      <div className="space-y-1.5">
        <SectionLabel>Campaign abilities</SectionLabel>
        {slots.map((slot) => (
          <div key={slot} className="flex flex-wrap items-center gap-1">
            <span className="w-24 text-muted-foreground">{SLOT_LABELS[slot]}</span>
            {bySlot[slot]?.map((a) => (
              <Tooltip key={a.id}>
                <TooltipTrigger asChild>
                  <Badge variant="secondary" className="cursor-default text-[10px]">
                    {a.name}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent side="left" className="max-w-60 text-xs">
                  {a.description?.trim() ? a.description : a.name}
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
