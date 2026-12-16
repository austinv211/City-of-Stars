import { useId } from "react";
import { useAddOnSettings, type SlotProps } from "@/addons/sdk";
import { meta } from "./meta";

/**
 * Starting as a vampire in the creator, when the DM allows it (R1, decision
 * 0033). The choice is applied once the character exists (decision 0079).
 */
export function StartAsVampire({ characterName, choice, setChoice }: SlotProps["creatorStep"]) {
  const id = useId();
  const settings = useAddOnSettings(meta.id);
  if (settings.players_may_join !== true) return null;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="flex min-h-11 items-center gap-3 text-sm font-medium">
        <input
          id={id}
          type="checkbox"
          className="size-5"
          checked={choice === true}
          onChange={(e) => setChoice(e.target.checked)}
        />
        Start {characterName || "this character"} as a vampire
      </label>
      <p className="text-xs text-muted-foreground">
        Your DM allows it. Hunger starts at 1, and healing costs Hunger.
      </p>
    </div>
  );
}
