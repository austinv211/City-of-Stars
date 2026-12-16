import { useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { requestedForm, type AbilityRequest, type Notice } from "@/core/lib/mechanics";

export interface RequestNames {
  ability: (id: string) => string;
  character: (id: string | null) => string;
  /** A form's display name, for a request that takes one. */
  form?: (key: string) => string;
}

/** " on Corin as Giant Toad (39 Temporary HP)": what a form request asks for. */
function requestedWording(details: unknown, names: RequestNames): string {
  const summary = (details as { summary?: unknown } | null)?.summary;
  // An add-on effect's request carries the database's own summary (0083).
  if (typeof summary === "string") return ` ${summary}`;
  const form = requestedForm(details);
  if (!form) return "";
  const on = form.target ? ` on ${names.character(form.target)}` : "";
  const hp = form.hp ? ` (${String(form.hp)} Temporary HP)` : "";
  return `${on} as ${names.form?.(form.form) ?? form.form}${hp}`;
}

function RequestRow({
  request,
  names,
  onAnswer,
}: {
  request: AbilityRequest;
  names: RequestNames;
  onAnswer: (approve: boolean) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const ability = names.ability(request.ability_id);
  const who = names.character(request.character_id);
  const what = requestedWording(request.details, names);
  async function answer(approve: boolean) {
    setBusy(true);
    try {
      await onAnswer(approve);
    } finally {
      setBusy(false);
    }
  }
  return (
    <li className="flex items-center gap-2 border-t border-border py-3">
      <span className="flex-1 text-sm">
        {who} wants to use {ability}
        {what}
      </span>
      <Button
        size="icon"
        variant="outline"
        className="size-11"
        disabled={busy}
        aria-label={`Decline ${ability} for ${who}`}
        onClick={() => void answer(false)}
      >
        <X className="size-4" />
      </Button>
      <Button
        size="icon"
        className="size-11"
        disabled={busy}
        aria-label={`Approve ${ability} for ${who}`}
        onClick={() => void answer(true)}
      >
        <Check className="size-4" />
      </Button>
    </li>
  );
}

/**
 * What waits on the DM (R7): ability requests to approve or decline, and
 * the notices triggers send. Players see their own requests waiting.
 */
export function RequestsList({
  isDM,
  requests,
  notices,
  names,
  onAnswer,
  onDismiss,
  onRequestRoll,
}: {
  isDM: boolean;
  requests: AbilityRequest[];
  notices: Notice[];
  names: RequestNames;
  onAnswer: (requestId: string, approve: boolean) => Promise<void>;
  onDismiss: (noticeId: string) => void;
  /** Ask the notice's character for a roll (R20); the DM only. */
  onRequestRoll?: (notice: Notice) => void;
}) {
  if (requests.length === 0 && notices.length === 0) {
    return <p className="py-4 text-sm text-muted-foreground">Nothing is waiting.</p>;
  }
  return (
    <ul>
      {requests.map((r) =>
        isDM ? (
          <RequestRow
            key={r.id}
            request={r}
            names={names}
            onAnswer={(approve) => onAnswer(r.id, approve)}
          />
        ) : (
          <li key={r.id} className="border-t border-border py-3 text-sm">
            {names.ability(r.ability_id)} for {names.character(r.character_id)}: waiting
            for the DM
          </li>
        ),
      )}
      {notices.map((n) => (
        <li
          key={n.id}
          className="flex flex-wrap items-center gap-2 border-t border-border py-3"
        >
          <span className="min-w-[min(100%,12rem)] flex-1 text-sm text-secondary">
            {n.message}
          </span>
          {onRequestRoll && n.character_id && (
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              aria-label={`Request a roll from ${names.character(n.character_id)}`}
              onClick={() => onRequestRoll(n)}
            >
              Request a roll
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="min-h-11"
            onClick={() => onDismiss(n.id)}
          >
            Dismiss
          </Button>
        </li>
      ))}
    </ul>
  );
}
