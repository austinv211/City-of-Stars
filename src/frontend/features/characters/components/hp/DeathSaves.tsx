import { Button } from "@/core/components/ui/button";
import { cn } from "@/lib/utils";

function Pip({
  filled,
  label,
  onClick,
}: {
  filled: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={filled}
      onClick={onClick}
      className={cn(
        "h-5 w-5 rounded-full border-2 transition-colors",
        filled
          ? "border-primary bg-primary"
          : "border-muted-foreground/40 bg-transparent hover:border-primary",
      )}
    />
  );
}

function Row({
  kind,
  count,
  onTap,
}: {
  kind: "success" | "failure";
  count: number;
  onTap: (index: number) => void;
}) {
  const success = kind === "success";
  return (
    <div className="flex items-center gap-2">
      <span
        className={cn(
          "w-16 text-xs font-medium",
          success ? "text-success" : "text-destructive",
        )}
      >
        {success ? "Success" : "Failure"}
      </span>
      <div className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <Pip
            key={i}
            label={`Death save ${kind} ${String(i + 1)}`}
            filled={count > i}
            onClick={() => onTap(i)}
          />
        ))}
      </div>
      {count >= 3 && (
        <span
          className={cn(
            "text-xs font-semibold",
            success ? "text-success" : "text-destructive",
          )}
        >
          {success ? "Stable!" : "Dead!"}
        </span>
      )}
    </div>
  );
}

/** Death saves: three pips each, and Clear once any is marked. */
export function DeathSaves({
  successes,
  failures,
  canEdit,
  onSuccess,
  onFailure,
  onClear,
}: {
  successes: number;
  failures: number;
  canEdit: boolean;
  onSuccess: (index: number) => void;
  onFailure: (index: number) => void;
  onClear: () => void;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Death Saves
        </p>
        {canEdit && (successes > 0 || failures > 0) && (
          <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={onClear}>
            Clear
          </Button>
        )}
      </div>
      <div className="space-y-1.5">
        <Row kind="success" count={successes} onTap={onSuccess} />
        <Row kind="failure" count={failures} onTap={onFailure} />
      </div>
    </div>
  );
}
