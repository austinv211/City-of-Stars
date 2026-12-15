import { MeterRow } from "@/core/components/MeterRow";
import { meterValue } from "@/core/hooks/useMechanics";
import type { Meter, MeterValue } from "@/core/lib/mechanics";

/** The campaign's party meters (R2); nothing when it has none (R11). */
export function PartyMeters({
  meters,
  values,
  isDM,
  onSet,
}: {
  meters: Meter[];
  values: MeterValue[];
  isDM: boolean;
  onSet: (meterId: string, value: number) => void;
}) {
  const party = meters.filter((m) => m.enabled && m.scope === "party");
  if (party.length === 0) return null;
  return (
    <ul className="space-y-4">
      {party.map((m) => {
        const v = meterValue(values, m, null);
        return (
          <MeterRow
            key={m.id}
            meter={m}
            value={v.value}
            notes={null}
            isDM={isDM}
            onSet={(n) => onSet(m.id, n)}
          />
        );
      })}
    </ul>
  );
}
