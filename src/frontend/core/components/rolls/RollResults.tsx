import { Button } from "@/core/components/ui/button";
import type { OpenRollRequest } from "@/core/hooks/useRollRequests";
import { outcome, rollLabel } from "@/core/lib/rollRequests";
import { cn } from "@/lib/utils";

const METHOD: Record<string, string> = { app: "in app", table: "table dice" };

function answerText(total: number, method: string | null, dc: number | null) {
  const verdict = outcome(total, dc);
  return [
    String(total),
    METHOD[method ?? "app"],
    verdict && (verdict === "pass" ? "Pass" : "Fail"),
  ]
    .filter(Boolean)
    .join(" · ");
}

/** The DM's open roll requests, with answers as they arrive (R23). */
export function RollResults({
  requests,
  names,
  onClose,
}: {
  requests: OpenRollRequest[];
  names: Record<string, string>;
  onClose: (requestId: string, cancel: boolean) => void;
}) {
  return (
    <div className="space-y-4">
      {requests.map((r) => {
        const label = rollLabel(r);
        const heading = r.dc === null ? label : `${label}, DC ${String(r.dc)}`;
        return (
          <section key={r.id} className="space-y-2 border border-border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="flex-1 font-medium">{heading}</h3>
              <Button
                variant="ghost"
                size="sm"
                className="min-h-11"
                aria-label={`Cancel ${label}`}
                onClick={() => onClose(r.id, true)}
              >
                Cancel
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                aria-label={`Close ${label}`}
                onClick={() => onClose(r.id, false)}
              >
                Close
              </Button>
            </div>
            {r.message && (
              <p className="text-sm italic text-muted-foreground">{`“${r.message}”`}</p>
            )}
            <ul aria-label={heading}>
              {r.targets.map((t) => {
                const verdict = t.total === null ? null : outcome(t.total, r.dc);
                return (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-2 border-t border-border py-2 text-sm"
                  >
                    <span>{names[t.character_id] ?? "A character"}</span>
                    {t.total === null ? (
                      <span className="text-muted-foreground">Waiting</span>
                    ) : (
                      <span
                        className={cn(
                          "tabular-nums",
                          verdict === "pass" && "text-success",
                          verdict === "fail" && "text-destructive",
                        )}
                      >
                        {answerText(t.total, t.method, r.dc)}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
