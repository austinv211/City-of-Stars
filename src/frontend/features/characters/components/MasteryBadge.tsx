import { Badge } from "@/core/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/core/components/ui/tooltip";
import { MASTERY_INFO } from "../data/rules2024";

/** A weapon's mastery property, with what it does on hover or focus. */
export function MasteryBadge({ mastery }: { mastery: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant="secondary"
          tabIndex={0}
          className="cursor-help text-xs underline decoration-muted-foreground/60 decoration-dotted underline-offset-2"
        >
          {mastery}
        </Badge>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs leading-relaxed">
        <span className="font-semibold">{mastery}.</span>{" "}
        {MASTERY_INFO[mastery as keyof typeof MASTERY_INFO]}
      </TooltipContent>
    </Tooltip>
  );
}
