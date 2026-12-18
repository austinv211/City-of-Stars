import { Loader2, Moon, Sun } from "lucide-react";
import { Button } from "@/core/components/ui/button";

/** Short and Long Rest for the character's own player. */
export function RestButtons({
  resting,
  disabled,
  shortDisabled,
  onShort,
  onLong,
}: {
  resting: boolean;
  disabled: boolean;
  shortDisabled: boolean;
  onShort: () => void;
  onLong: () => void;
}) {
  const icon = (Idle: typeof Sun) =>
    resting ? (
      <Loader2 className="mr-1 h-3 w-3 animate-spin" />
    ) : (
      <Idle className="mr-1 h-3 w-3" />
    );
  return (
    <div className="flex gap-1.5">
      <Button
        size="sm"
        variant="outline"
        className="h-7 text-xs"
        disabled={disabled || shortDisabled}
        onClick={onShort}
      >
        {icon(Sun)}
        Short Rest
      </Button>
      <Button
        size="sm"
        variant="outline"
        className="h-7 text-xs"
        disabled={disabled}
        onClick={onLong}
      >
        {icon(Moon)}
        Long Rest
      </Button>
    </div>
  );
}
