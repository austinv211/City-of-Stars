import { useAddOnMechanics, useIsDM, type SlotProps } from "@/addons/sdk";
import { EnemyPolymorph } from "./EnemyPolymorph";
import { meta } from "./meta";
import { POLYMORPH } from "./polymorph";

/**
 * Wild Forms in the encounter's quick view: the DM's Polymorph, for an
 * enemy who casts it on this character mid-fight (R5, decision 0092).
 */
export function WildFormsEncounter({
  campaignId,
  characterId,
}: SlotProps["encounterSection"]) {
  const isDM = useIsDM();
  const mech = useAddOnMechanics(campaignId, meta.id);
  if (!isDM || !mech.ability(POLYMORPH)) return null;
  return (
    <section aria-label="Polymorph" className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Polymorph
      </h3>
      <EnemyPolymorph campaignId={campaignId} characterId={characterId} />
    </section>
  );
}
