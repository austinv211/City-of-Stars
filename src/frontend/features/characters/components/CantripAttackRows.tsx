import { Badge } from "@/core/components/ui/badge";
import type { CantripAttack } from "../lib/cantripAttacks";

const short = (ability: string) => ability.slice(0, 3).toUpperCase();
const signed = (n: number) => (n >= 0 ? `+${String(n)}` : String(n));

/** Damage cantrips from the Spells list, read-only (decision 0005). */
export function CantripAttackRows({ rows }: { rows: CantripAttack[] }) {
  return (
    <>
      {rows.map((r) => (
        <div key={r.name} className="flex items-center gap-2 rounded-md px-3 py-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">{r.name}</span>
              <Badge variant="secondary" className="text-xs">
                Cantrip
              </Badge>
            </div>
            <span className="text-xs text-muted-foreground">
              {r.kind === "attack"
                ? `Hit: ${signed(r.bonus ?? 0)}`
                : `DC ${String(r.dc)} ${short(r.saveAbility ?? "")} save`}{" "}
              · {r.dice}
              {r.damageMod ? signed(r.damageMod) : ""} {r.damageType ?? ""}
              {r.notes.length > 0 && ` · ${r.notes.join(", ")}`}
            </span>
          </div>
        </div>
      ))}
    </>
  );
}
