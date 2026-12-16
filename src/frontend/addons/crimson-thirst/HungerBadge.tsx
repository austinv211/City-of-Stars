import { useAddOnMechanics, type SlotProps } from "@/addons/sdk";
import { HungerDrops } from "./HungerDrops";
import { HUNGER, HUNGER_MAX, meta } from "./meta";

/** A vampire's Hunger on their card and encounter row, for everyone (decision 0075). */
export function HungerBadge({ campaignId, characterId }: SlotProps["characterBadge"]) {
  const mech = useAddOnMechanics(campaignId, meta.id);
  if (!mech.appliesTo(HUNGER, characterId)) return null;
  const hunger = mech.value(HUNGER, characterId);
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-medium">
      <HungerDrops value={hunger} max={HUNGER_MAX} small />
      Hunger {hunger}
    </span>
  );
}
