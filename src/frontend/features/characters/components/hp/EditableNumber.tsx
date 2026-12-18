import { useRef, useState } from "react";
import { Input } from "@/core/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * A number shown large that its editor taps to change: Enter or leaving
 * saves, Escape puts it back. A read-only viewer sees just the number.
 */
export function EditableNumber({
  label,
  value,
  shown = String(value),
  canEdit,
  onSave,
  className,
  inputClassName,
}: {
  label: string;
  value: number;
  /** What to show in place of the number, such as "+4" or "—". */
  shown?: string;
  canEdit: boolean;
  onSave: (value: number) => void;
  className?: string;
  inputClassName?: string;
}) {
  const [draft, setDraft] = useState<number | null>(null);
  // Enter and Escape close the box, and closing it can blur it too: only the
  // first of those counts, so Escape never saves and Enter saves once.
  const closed = useRef(false);

  // leading-none goes last: tailwind-merge lets a text size reset it.
  if (!canEdit) return <p className={cn(className, "leading-none")}>{shown}</p>;

  if (draft === null) {
    return (
      <button
        type="button"
        aria-label={`${label}: ${shown}. Edit`}
        title="Click to edit"
        className={cn(
          "block w-full transition-colors hover:text-primary",
          className,
          "leading-none",
        )}
        onClick={() => {
          closed.current = false;
          setDraft(value);
        }}
      >
        {shown}
      </button>
    );
  }

  const close = (save: boolean) => {
    if (closed.current) return;
    closed.current = true;
    if (save) onSave(draft);
    setDraft(null);
  };
  return (
    <Input
      ref={(el) => el?.focus()}
      type="number"
      aria-label={label}
      className={cn("text-center font-bold", inputClassName)}
      value={draft}
      onChange={(e) => setDraft(parseInt(e.target.value) || 0)}
      onBlur={() => close(true)}
      onKeyDown={(e) => {
        if (e.key === "Enter") close(true);
        if (e.key === "Escape") close(false);
      }}
    />
  );
}
