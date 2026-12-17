import { useId, useState } from "react";
import {
  Button,
  Label,
  NativeSelect,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  type CampaignCharacter,
  type MonsterContent,
} from "@/addons/sdk";
import { BeastPicker } from "./BeastPicker";
import { fitsTarget } from "./polymorph";

/**
 * A player's Polymorph (R7, decision 0069): the target, themselves or an
 * ally taken as willing (0092), and the Beast. The DM approves it.
 */
export function PolymorphDialog({
  casterId,
  roster,
  onCast,
  onClose,
}: {
  casterId: string;
  roster: readonly CampaignCharacter[];
  onCast: (beast: MonsterContent, targetId: string) => Promise<void>;
  onClose: () => void;
}) {
  const targetSelect = useId();
  const [targetId, setTargetId] = useState(
    roster.find((c) => c.id !== casterId)?.id ?? casterId,
  );
  const [picked, setPicked] = useState<MonsterContent | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const target = roster.find((c) => c.id === targetId);
  const level = target?.level ?? 1;
  const chosen = fitsTarget(picked, level);

  async function cast() {
    if (!chosen) return;
    setBusy(true);
    setError(null);
    try {
      await onCast(chosen, targetId);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ResponsiveDialog open onOpenChange={(open) => !open && onClose()}>
      <ResponsiveDialogContent className="sm:max-w-xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Cast Polymorph</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={targetSelect}>Target</Label>
            <NativeSelect
              id={targetSelect}
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
            >
              {roster.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id === casterId ? `${c.name} (you)` : c.name} · level {c.level}
                </option>
              ))}
            </NativeSelect>
          </div>
          <BeastPicker
            level={level}
            targetName={target?.name ?? "the target"}
            picked={chosen}
            onPick={setPicked}
          />
          <p className="text-sm text-muted-foreground">
            When it takes effect it spends a level 4 or higher spell slot and the
            caster&apos;s Concentration. The target gets Temporary Hit Points equal to
            the Beast&apos;s HP.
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
            disabled={!chosen || busy}
            onClick={() => void cast()}
          >
            Ask the DM
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
