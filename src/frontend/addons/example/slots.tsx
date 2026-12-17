import { Button, useCharacterAddOnData, type SlotProps } from "@/addons/sdk";
import { meta } from "./meta";

/** The same taps at the top of the sheet: one copy shared with the panel below. */
export function SheetTop({ characterId }: SlotProps["sheetTop"]) {
  const { data } = useCharacterAddOnData(meta, characterId, { taps: 0 });
  return <p className="text-sm">Example taps at the top: {data.taps}</p>;
}

export function SheetPanel({ characterId, canEdit }: SlotProps["sheetPanel"]) {
  const { data, save } = useCharacterAddOnData(meta, characterId, { taps: 0 });
  return (
    <section aria-label="Example panel" className="space-y-2 border border-border p-3">
      <p className="text-sm">Example taps: {data.taps}</p>
      {canEdit && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => void save({ taps: data.taps + 1 })}
        >
          Tap
        </Button>
      )}
    </section>
  );
}

export function Badge() {
  return <span className="text-xs text-muted-foreground">Example</span>;
}

export function EncounterSection() {
  return (
    <section aria-label="Example encounter section" className="text-sm">
      Example encounter section
    </section>
  );
}

export function CampaignPanel({ isDM }: SlotProps["campaignPanel"]) {
  return (
    <section aria-label="Example campaign panel" className="text-sm">
      Example campaign panel{isDM ? " (DM)" : ""}
    </section>
  );
}

export function Settings({ settings, onChange }: SlotProps["settings"]) {
  const loud = settings.loud === true;
  return (
    <label htmlFor="example-loud" className="flex min-h-11 items-center gap-2 text-sm">
      <input
        id="example-loud"
        type="checkbox"
        checked={loud}
        onChange={() => onChange({ ...settings, loud: !loud })}
      />
      Loud mode
    </label>
  );
}

/** Draws the app's portrait untouched, so the example changes nothing visible. */
export function Portrait({ children }: SlotProps["portrait"]) {
  return children;
}

export function CreatorStep({ characterName }: SlotProps["creatorStep"]) {
  return (
    <p className="text-sm">
      Example creator step for {characterName || "a new character"}
    </p>
  );
}
