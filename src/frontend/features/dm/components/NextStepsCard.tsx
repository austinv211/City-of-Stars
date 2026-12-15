import { ChevronRight, X } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/core/components/ui/button";

export interface NextStep {
  id: string;
  title: string;
  detail: string;
  to: string;
  done: boolean;
}

/**
 * What a DM does after making a campaign (R18). Each step leaves once it's
 * done; the card leaves when all are, or when the DM dismisses it.
 */
export function NextStepsCard({
  steps,
  onDismiss,
}: {
  steps: NextStep[];
  onDismiss: () => void;
}) {
  const open = steps.filter((s) => !s.done);
  if (open.length === 0) return null;
  return (
    <section
      aria-labelledby="next-steps-heading"
      className="border border-t-2 border-border border-t-success bg-card"
    >
      <div className="flex items-center justify-between pl-4">
        <h2
          id="next-steps-heading"
          className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
        >
          Next steps
        </h2>
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="Dismiss next steps"
          onClick={onDismiss}
        >
          <X className="size-4" />
        </Button>
      </div>
      <ul>
        {open.map((s) => (
          <li key={s.id} className="border-t border-border">
            <Link
              to={s.to}
              className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-muted/40"
            >
              <span className="flex flex-1 flex-col">
                <span className="font-semibold">{s.title}</span>
                <span className="text-xs text-muted-foreground">{s.detail}</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-4 text-primary" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
