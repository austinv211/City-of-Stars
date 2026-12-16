import { useId } from "react";
import type { SlotProps } from "@/addons/sdk";

/** The DM's setting: may players start as a vampire? Off by default (decision 0033). */
export function Settings({ settings, onChange }: SlotProps["settings"]) {
  const id = useId();
  const on = settings.players_may_join === true;
  return (
    <label htmlFor={id} className="flex min-h-11 items-center gap-3 text-sm">
      <input
        id={id}
        type="checkbox"
        className="size-5"
        checked={on}
        onChange={() => onChange({ ...settings, players_may_join: !on })}
      />
      Players can start as a vampire when creating a character
    </label>
  );
}
