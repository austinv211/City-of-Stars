import { useState } from "react";
import {
  Button,
  requestedForm,
  useAddOnMechanics,
  useCampaignCharacters,
  useFormNames,
  useIsDM,
  useKnowsSpell,
  type SlotProps,
} from "@/addons/sdk";
import { meta } from "./meta";
import { POLYMORPH, polymorphDetails } from "./polymorph";
import { PolymorphDialog } from "./PolymorphDialog";

/**
 * Casting Polymorph from the caster's sheet (R7, decision 0069): for a
 * character with the spell, or the DM on any sheet. The DM approves a
 * player's cast before anything changes.
 */
export function PolymorphPanel({ campaignId, characterId, canEdit }: SlotProps["sheetPanel"]) {
  const isDM = useIsDM();
  const knows = useKnowsSpell(characterId, "Polymorph");
  const mech = useAddOnMechanics(campaignId, meta.id);
  const roster = useCampaignCharacters(campaignId);
  const request = mech.openRequest(POLYMORPH, characterId);
  const asked = requestedForm(request?.details);
  const nameOf = useFormNames([asked?.form]);
  const [open, setOpen] = useState(false);
  if (!canEdit || !(knows || isDM) || !mech.ability(POLYMORPH)) return null;
  const targetName = roster.find((c) => c.id === asked?.target)?.name ?? "someone";

  return (
    <section aria-label="Polymorph" className="space-y-2 border border-border p-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Polymorph
      </h3>
      {asked ? (
        <p role="status" className="text-sm">
          Waiting for the DM: Polymorph on {targetName} as {nameOf(asked.form)}.
        </p>
      ) : (
        <Button variant="outline" className="h-11" onClick={() => setOpen(true)}>
          Cast Polymorph
        </Button>
      )}
      {open && (
        <PolymorphDialog
          casterId={characterId}
          roster={roster}
          isDM={isDM}
          onCast={async (beast, targetId) => {
            await mech.use(POLYMORPH, characterId, polymorphDetails(beast, targetId));
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </section>
  );
}
