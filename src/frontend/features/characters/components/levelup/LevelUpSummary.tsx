import type { Ability } from "@/lib/ruleset/schema";
import { capitalize } from "../../lib/grantLabels";

interface Props {
  fromLevel: number;
  hpMax: number | null;
  hpGain: number;
  subclassName: string | null;
  abilityGains: Partial<Record<Ability, number>>;
  /** describeSync's lines: what gets added to the sheet. */
  additions: string[] | null;
  error: string | null;
}

/** Level-up step 3: everything that's about to change, before it's written. */
export function LevelUpSummary(props: Props) {
  const { fromLevel, hpMax, hpGain, subclassName, abilityGains, additions } = props;
  const rows: [string, string][] = [
    ["Level", `${String(fromLevel)} → ${String(fromLevel + 1)}`],
    [
      "HP max",
      `${String(hpMax ?? 0)} → ${String((hpMax ?? 0) + hpGain)} (+${String(hpGain)})`,
    ],
  ];
  if (subclassName) rows.push(["Subclass", subclassName]);
  const gains = Object.entries(abilityGains);
  if (gains.length)
    rows.push([
      "Ability scores",
      gains.map(([a, g]) => `${capitalize(a)} +${String(g)}`).join(", "),
    ]);

  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Summary</h3>
      <dl className="space-y-2 rounded-md bg-muted/40 p-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {additions === null ? (
        <p className="text-sm italic text-muted-foreground">Checking the sheet…</p>
      ) : additions.length > 0 ? (
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Added to the sheet
          </p>
          <ul className="space-y-0.5 text-sm">
            {additions.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {props.error && (
        <p role="alert" className="text-sm text-destructive">
          {props.error}
        </p>
      )}
    </div>
  );
}
