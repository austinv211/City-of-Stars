import type { ReactNode } from "react";
import {
  BarChart3,
  Heart,
  HeartPulse,
  Skull,
  Star,
  Swords,
  Target,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/components/ui/card";
import { Separator } from "@/core/components/ui/separator";
import { useCampaign } from "@/core/context/CampaignContext";
import type { Meter, MeterValue } from "@/core/lib/mechanics";
import { setMeterValue } from "@/core/lib/mechanicsApi";
import { usePartyStats } from "../hooks/usePartyStats";
import { PartyMeters } from "./PartyMeters";

function StatRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="shrink-0 text-muted-foreground">{icon}</span>
      <span className="flex-1 text-muted-foreground">{label}</span>
      <span className="font-bold tabular-nums">{value.toLocaleString()}</span>
    </div>
  );
}

const ROWS: { key: string; label: string; icon: ReactNode }[] = [
  {
    key: "total_damage_dealt",
    label: "Total Damage Dealt",
    icon: <Swords className="h-3.5 w-3.5" />,
  },
  {
    key: "total_hp_healed",
    label: "Total HP Healed",
    icon: <HeartPulse className="h-3.5 w-3.5" />,
  },
  {
    key: "total_hp_lost",
    label: "Total HP Lost",
    icon: <Heart className="h-3.5 w-3.5" />,
  },
  {
    key: "total_crits",
    label: "Critical Hits",
    icon: <Star className="h-3.5 w-3.5" />,
  },
  { key: "total_fumbles", label: "Fumbles", icon: <Target className="h-3.5 w-3.5" /> },
  {
    key: "monsters_defeated",
    label: "Monsters Defeated",
    icon: <Skull className="h-3.5 w-3.5" />,
  },
];

/** The campaign's party meters (R2) and its combat totals. */
export function PartyStatsPanel({
  meters,
  values,
}: {
  meters: Meter[];
  values: MeterValue[];
}) {
  const { campaign, isDM } = useCampaign();
  const { totals, loading } = usePartyStats(campaign?.id);
  const hasMeters = meters.some((m) => m.enabled && m.scope === "party");

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          <BarChart3 className="h-4 w-4" />
          Party Stats
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <PartyMeters
          meters={meters}
          values={values}
          isDM={isDM}
          onSet={(id, v) => void setMeterValue(id, v)}
        />
        {hasMeters && <Separator />}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Campaign Combat Log
          </p>
          {loading ? (
            <p className="text-xs text-muted-foreground">Loading party stats…</p>
          ) : (
            <div className="space-y-2">
              {ROWS.map((r) => (
                <StatRow
                  key={r.key}
                  icon={r.icon}
                  label={r.label}
                  value={totals[r.key] ?? 0}
                />
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
