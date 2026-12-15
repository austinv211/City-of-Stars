import type { Tables } from "@/types/database";

export type CampaignLogEntry = Pick<
  Tables<"campaign_log">,
  "id" | "meter_name" | "old_value" | "new_value" | "cause" | "changed_at"
>;

/** Every change to a party meter, newest first, with its cause (R9). */
export function CampaignLog({ entries }: { entries: CampaignLogEntry[] }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">Party meter log</h2>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">No party meter has changed yet.</p>
      ) : (
        <ul>
          {entries.map((e) => (
            <li
              key={e.id}
              className="flex flex-wrap items-baseline gap-x-3 border-t border-border py-2 text-sm"
            >
              <span className="font-medium tabular-nums">
                {`${e.meter_name} ${String(e.old_value)} → ${String(e.new_value)}`}
              </span>
              <span className="text-secondary">{e.cause}</span>
              <time
                dateTime={e.changed_at}
                className="ml-auto text-xs text-muted-foreground"
              >
                {new Date(e.changed_at).toLocaleString()}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
