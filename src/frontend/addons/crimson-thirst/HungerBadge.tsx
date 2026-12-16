import { useAddOnMechanics, type SlotProps } from "@/addons/sdk";
import { HungerDrops } from "./HungerDrops";
import { CRIMSON, FRENZY, HUNGER, HUNGER_MAX, meta } from "./meta";

/**
 * A vampire's Hunger on their card and encounter row, for everyone (decision
 * 0075), and "Frenzied" while they are, which turns the card's border (0076).
 */
export function HungerBadge({ campaignId, characterId }: SlotProps["characterBadge"]) {
  const mech = useAddOnMechanics(campaignId, meta.id);
  if (!mech.appliesTo(HUNGER, characterId)) return null;
  const hunger = mech.value(HUNGER, characterId);
  const frenzied =
    mech.appliesTo(FRENZY, characterId) && mech.value(FRENZY, characterId) > 0;
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-medium">
      <HungerDrops value={hunger} max={HUNGER_MAX} small />
      Hunger {hunger}
      {frenzied && (
        <span
          data-addon-accent="danger"
          className="px-1.5 py-0.5 font-semibold"
          style={{ background: CRIMSON, color: "oklch(0.15 0.02 25)" }}
        >
          Frenzied
        </span>
      )}
    </span>
  );
}
