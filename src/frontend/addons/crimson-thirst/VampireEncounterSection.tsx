import { useAddOnMechanics, type SlotProps } from "@/addons/sdk";
import { FeedButton, SiredVictims } from "./FeedControls";
import { HungerDrops } from "./HungerDrops";
import { FRENZY, HUNGER, HUNGER_MAX, hungerStatus, meta } from "./meta";

/**
 * A vampire's Hunger and Feed in the encounter quick reference (R5,
 * decision 0082), with the DM's word on victims given blood (R7).
 */
export function VampireEncounterSection({
  campaignId,
  characterId,
  canEdit,
}: SlotProps["encounterSection"]) {
  const mech = useAddOnMechanics(campaignId, meta.id);
  if (!mech.appliesTo(HUNGER, characterId)) return null;
  const hunger = mech.value(HUNGER, characterId);
  const frenzied = !!mech.meter(FRENZY) && mech.value(FRENZY, characterId) > 0;
  return (
    <section
      aria-label="Vampire"
      className="flex flex-col gap-2 border-t border-border pt-3"
    >
      <div className="flex flex-wrap items-center gap-3">
        <HungerDrops value={hunger} max={HUNGER_MAX} />
        <span className="text-muted-foreground">{hungerStatus(hunger, frenzied)}</span>
        {canEdit && <FeedButton campaignId={campaignId} characterId={characterId} />}
      </div>
      <SiredVictims campaignId={campaignId} characterId={characterId} />
    </section>
  );
}
