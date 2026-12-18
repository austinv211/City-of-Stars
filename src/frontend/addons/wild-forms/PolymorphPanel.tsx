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
  WaitingForDm,
} from "@/addons/sdk";
import { EnemyPolymorph } from "./EnemyPolymorph";
import { meta } from "./meta";
import { POLYMORPH, polymorphDetails } from "./polymorph";
import { PolymorphDialog } from "./PolymorphDialog";

/**
 * Polymorph on a sheet. The DM casts it as an enemy, on this character,
 * with a save (decision 0092); a player whose character knows the spell
 * casts it on themselves or an ally, and the DM approves (0069).
 */
export function PolymorphPanel({
  campaignId,
  characterId,
  canEdit,
}: SlotProps["sheetPanel"]) {
  const isDM = useIsDM();
  const knows = useKnowsSpell(characterId, "Polymorph");
  const mech = useAddOnMechanics(campaignId, meta.id);
  if (!canEdit || !(knows || isDM) || !mech.ability(POLYMORPH)) return null;

  return (
    <section aria-label="Polymorph" className="space-y-2 border border-border p-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Polymorph
      </h3>
      {isDM ? (
        <EnemyPolymorph campaignId={campaignId} characterId={characterId} />
      ) : (
        <PlayerPolymorph campaignId={campaignId} characterId={characterId} />
      )}
    </section>
  );
}

/** The player's own cast, waiting on the DM once asked (R7, decision 0069). */
function PlayerPolymorph({
  campaignId,
  characterId,
}: {
  campaignId: string;
  characterId: string;
}) {
  const mech = useAddOnMechanics(campaignId, meta.id);
  const roster = useCampaignCharacters(campaignId);
  const asked = requestedForm(mech.openRequest(POLYMORPH, characterId)?.details);
  const nameOf = useFormNames([asked?.form]);
  const [open, setOpen] = useState(false);

  if (asked) {
    const targetName = roster.find((c) => c.id === asked.target)?.name ?? "someone";
    return (
      <WaitingForDm
        label="Polymorph"
        onWithdraw={() => mech.withdraw(POLYMORPH, characterId)}
      >
        Waiting for the DM: Polymorph on {targetName} as {nameOf(asked.form)}.
      </WaitingForDm>
    );
  }
  return (
    <>
      <Button variant="outline" className="h-11" onClick={() => setOpen(true)}>
        Cast Polymorph
      </Button>
      {open && (
        <PolymorphDialog
          casterId={characterId}
          roster={roster}
          onCast={async (beast, targetId) => {
            await mech.use(POLYMORPH, characterId, polymorphDetails(beast, targetId));
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
