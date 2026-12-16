import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * A native <select> styled like Input. On phones it opens the platform's
 * own picker, which suits short lists of choices in a form.
 */
export function NativeSelect({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "flex h-[var(--control-h)] w-full rounded-md border border-border bg-input px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className,
      )}
      {...props}
    />
  );
}
