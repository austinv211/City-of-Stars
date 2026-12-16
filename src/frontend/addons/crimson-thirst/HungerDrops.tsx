import { Droplet } from "lucide-react";
import { CRIMSON } from "./meta";

/**
 * Hunger as drops, filled crimson up to the value (decision 0075). One
 * meter for screen readers; the drops themselves are decoration.
 */
export function HungerDrops({
  value,
  max,
  small = false,
}: {
  value: number;
  max: number;
  small?: boolean;
}) {
  return (
    <span
      role="meter"
      aria-label="Hunger"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={small ? "inline-flex gap-0.5" : "inline-flex gap-1"}
    >
      {Array.from({ length: max }, (_, i) => {
        const filled = i < value;
        return (
          <Droplet
            key={i}
            aria-hidden="true"
            data-filled={filled}
            className={small ? "size-3.5" : "size-7"}
            color={filled ? CRIMSON : "var(--muted-foreground)"}
            fill={filled ? CRIMSON : "none"}
          />
        );
      })}
    </span>
  );
}
