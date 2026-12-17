import { useId, useState } from "react";
import {
  Button,
  Input,
  Label,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  requestRoll,
  useCampaignCharacters,
  type MonsterContent,
} from "@/addons/sdk";
import { BeastPicker } from "./BeastPicker";
import { enemyPolymorph, fitsTarget } from "./polymorph";

/** A typical spell save DC for a caster who knows Polymorph (CR 7 or so). */
const DEFAULT_DC = 15;

/**
 * The DM's Polymorph: an enemy casts it on this character (decision 0092).
 * The player saves in the roll pop-up; a failure makes them the Beast.
 */
export function EnemyPolymorph({
  campaignId,
  characterId,
}: {
  campaignId: string;
  characterId: string;
}) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  return (
    <>
      <Button
        variant="outline"
        className="h-11"
        onClick={() => {
          setSent(false);
          setOpen(true);
        }}
      >
        An enemy casts Polymorph
      </Button>
      {sent && (
        <p role="status" className="text-sm text-muted-foreground">
          Sent. A failed Wisdom save turns them into the Beast.
        </p>
      )}
      {open && (
        <EnemyPolymorphDialog
          campaignId={campaignId}
          characterId={characterId}
          onSent={() => setSent(true)}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function EnemyPolymorphDialog({
  campaignId,
  characterId,
  onSent,
  onClose,
}: {
  campaignId: string;
  characterId: string;
  onSent: () => void;
  onClose: () => void;
}) {
  const dcId = useId();
  const target = useCampaignCharacters(campaignId).find((c) => c.id === characterId);
  const level = target?.level ?? 1;
  const name = target?.name ?? "this character";
  const [picked, setPicked] = useState<MonsterContent | null>(null);
  const [dc, setDc] = useState(String(DEFAULT_DC));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chosen = fitsTarget(picked, level);
  const dcValue = Number(dc);
  const dcOk = Number.isInteger(dcValue) && dcValue >= 1 && dcValue <= 30;

  async function send() {
    if (!chosen || !dcOk) return;
    setBusy(true);
    setError(null);
    try {
      await requestRoll(enemyPolymorph(campaignId, characterId, chosen, dcValue));
      onSent();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ResponsiveDialog open onOpenChange={(o) => !o && onClose()}>
      <ResponsiveDialogContent className="sm:max-w-xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{`Polymorph ${name}`}</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={dcId}>Save DC</Label>
            <Input
              id={dcId}
              inputMode="numeric"
              className="w-24"
              value={dc}
              onChange={(e) => setDc(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              The enemy caster&apos;s spell save DC.
            </p>
          </div>
          <BeastPicker
            level={level}
            targetName={name}
            picked={chosen}
            onPick={setPicked}
          />
          <p className="text-sm text-muted-foreground">
            {name} makes a Wisdom saving throw. On a failure they become the Beast, with
            its HP as Temporary Hit Points, until those run out, you return them to
            normal, or a Long Rest.
          </p>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" className="h-11" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="h-11"
            disabled={!chosen || !dcOk || busy}
            onClick={() => void send()}
          >
            Ask for the save
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
