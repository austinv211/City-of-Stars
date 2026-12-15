import { Minus, Plus } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { MeterSegments } from "@/core/components/MeterSegments";
import type { Meter, MeterColor } from "@/core/lib/mechanics";

/**
 * One campaign meter with its name, value, description and notes (R2, R3).
 * The DM gets − and + to set it by hand (R7).
 */
export function MeterRow({
  meter,
  value,
  notes,
  isDM,
  onSet,
}: {
  meter: Meter;
  value: number;
  notes: string | null;
  isDM: boolean;
  onSet: (v: number) => void;
}) {
  return (
    <li className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{meter.name}</span>
        <span className="flex items-center gap-1 text-sm tabular-nums text-muted-foreground">
          {isDM && (
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              aria-label={`Lower ${meter.name}`}
              disabled={value <= meter.min_value}
              onClick={() => onSet(value - 1)}
            >
              <Minus className="size-4" />
            </Button>
          )}
          {value} / {meter.max_value}
          {isDM && (
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              aria-label={`Raise ${meter.name}`}
              disabled={value >= meter.max_value}
              onClick={() => onSet(value + 1)}
            >
              <Plus className="size-4" />
            </Button>
          )}
        </span>
      </div>
      <MeterSegments
        label={meter.name}
        value={value}
        min={meter.min_value}
        max={meter.max_value}
        color={meter.color as MeterColor}
      />
      {meter.description && (
        <p className="text-xs text-muted-foreground">{meter.description}</p>
      )}
      {notes && <p className="whitespace-pre-wrap text-sm">{notes}</p>}
    </li>
  );
}
