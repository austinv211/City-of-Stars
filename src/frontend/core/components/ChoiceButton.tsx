import { cn } from "@/lib/utils";

/** One option in a role="radiogroup" of large, tappable choices. */
export function ChoiceButton({
  checked,
  label,
  onSelect,
}: {
  checked: boolean;
  label: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={cn(
        "min-h-11 border px-3 text-left text-sm",
        checked ? "border-primary bg-primary/10" : "border-border",
      )}
    >
      {label}
    </button>
  );
}
