import { Avatar, AvatarFallback, AvatarImage } from "@/core/components/ui/avatar";
import { Card, CardContent } from "@/core/components/ui/card";
import { MeterSegments } from "@/core/components/MeterSegments";
import { meterValue } from "@/core/hooks/useMechanics";
import { appliesTo, type Meter, type MeterColor, type MeterValue } from "@/core/lib/mechanics";
import { meterShown } from "@/core/addons/addons";
import { useCurrentAddOns } from "@/core/addons/addOnsState";
import type { Character } from "@/features/characters/types/character.types";

/** A character's card on the campaign page, with their meters (R3). */
export function CharacterStatMeter({
  character,
  meters,
  values,
}: {
  character: Character;
  meters: Meter[];
  values: MeterValue[];
}) {
  const initials = character.name.slice(0, 2).toUpperCase();
  const { modules } = useCurrentAddOns();
  // A meter for chosen characters shows only on theirs (decision 0077), and
  // an add-on can hide one that doesn't fit the character, such as
  // Evolution on a non-Druid (decision 0087).
  const own = meters.filter(
    (m) =>
      m.enabled &&
      m.scope === "character" &&
      appliesTo(m, character.id) &&
      meterShown(modules, m, character),
  );
  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9">
            {character.portrait_url && (
              <AvatarImage src={character.portrait_url} alt={character.name} />
            )}
            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-semibold">{character.name}</p>
            <p className="text-xs text-muted-foreground">
              {character.class} · Lv. {character.level}
            </p>
          </div>
        </div>
        {own.map((m) => {
          const v = meterValue(values, m, character.id).value;
          return (
            <div key={m.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{m.name}</span>
                <span className="font-medium tabular-nums text-foreground">
                  {v} / {m.max_value}
                </span>
              </div>
              <MeterSegments
                label={`${character.name}: ${m.name}`}
                value={v}
                min={m.min_value}
                max={m.max_value}
                color={m.color as MeterColor}
                className="h-2"
              />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
