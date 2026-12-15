import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { MeterColor } from "@/core/lib/mechanics";

/** Above this many points, segments would be too thin to read. */
const MAX_SEGMENTS = 20;

/**
 * A campaign meter (R2, decision 0039): one segment per point in the DM's
 * palette colour, or one filled track for wide ranges.
 */
export function MeterSegments({
  label,
  value,
  min,
  max,
  color,
  className,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  color: MeterColor;
  className?: string;
}) {
  const points = max - min;
  const filled = Math.max(0, Math.min(points, value - min));
  const style = { "--meter": `var(--meter-${color})` } as CSSProperties;
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={`${String(value)} of ${String(max)}`}
      style={style}
      className={cn("flex h-3 gap-0.5", className)}
    >
      {points > MAX_SEGMENTS ? (
        <div className="h-full flex-1 border border-[var(--meter)] bg-[color-mix(in_oklch,var(--meter)_12%,transparent)]">
          <div
            data-track-fill
            className="h-full bg-[var(--meter)]"
            style={{ width: `${String(Math.round((filled / points) * 100))}%` }}
          />
        </div>
      ) : (
        Array.from({ length: points }, (_, i) => (
          <span
            key={i}
            data-segment={i < filled ? "on" : "off"}
            className={cn(
              "h-full flex-1 border border-[var(--meter)]",
              i < filled
                ? "bg-[var(--meter)]"
                : "bg-[color-mix(in_oklch,var(--meter)_12%,transparent)]",
            )}
          />
        ))
      )}
    </div>
  );
}
