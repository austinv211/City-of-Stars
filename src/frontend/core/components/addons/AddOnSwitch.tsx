import { cn } from "@/lib/utils";

/** The add-on on/off switch (demo pick A): a square track, label beside it. */
export function AddOnSwitch({
  name,
  on,
  busy,
  onToggle,
}: {
  name: string;
  on: boolean;
  busy?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={name}
      disabled={busy}
      onClick={onToggle}
      className="flex min-h-11 items-center gap-2.5 text-sm disabled:opacity-60"
    >
      <span aria-hidden="true">{on ? "On" : "Off"}</span>
      <span
        aria-hidden="true"
        className={cn(
          "flex h-6 w-11 p-[3px] transition-colors",
          on ? "justify-end bg-primary" : "justify-start bg-muted-foreground/40",
        )}
      >
        <span className="size-[18px] bg-foreground" />
      </span>
    </button>
  );
}

export function ComingSoon({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "border border-secondary/50 px-2.5 py-1.5 text-xs uppercase tracking-[0.08em] text-secondary",
        className,
      )}
    >
      Coming soon
    </span>
  );
}
