import { useState, type ReactNode } from "react";
import { Button } from "@/core/components/ui/button";

/**
 * A request waiting on the DM, with a quiet Withdraw for its player
 * (#60, decision 0097). Without `onWithdraw` it only says what's waiting.
 */
export function WaitingForDm({
  label,
  onWithdraw,
  children,
}: {
  /** The ability's name, for the button's accessible name. */
  label: string;
  onWithdraw?: () => Promise<void>;
  children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  async function withdraw() {
    if (!onWithdraw) return;
    setBusy(true);
    setProblem(null);
    try {
      await onWithdraw();
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "That didn't go through. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span role="status" className="flex items-center gap-1 text-sm text-secondary">
        {children}
      </span>
      {onWithdraw && (
        <Button
          size="sm"
          variant="ghost"
          disabled={busy}
          aria-label={`Withdraw the ${label} request`}
          onClick={() => void withdraw()}
        >
          Withdraw
        </Button>
      )}
      {problem && (
        <p role="alert" className="w-full text-sm text-destructive">
          {problem}
        </p>
      )}
    </div>
  );
}
