import { useId, useState } from "react";
import {
  Button,
  Input,
  Label,
  NativeSelect,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  formHint,
  useBeasts,
  type CampaignCharacter,
  type MonsterContent,
} from "@/addons/sdk";
import { polymorphBeasts } from "./polymorph";

/** Enough to pick from without a long scroll; search finds the rest. */
const SHOWN = 30;

/**
 * Picking Polymorph's target and Beast (R7, decision 0069): the Beast's CR
 * is at most the target's level. A player's cast goes to the DM.
 */
export function PolymorphDialog({
  casterId,
  roster,
  isDM,
  onCast,
  onClose,
}: {
  casterId: string;
  roster: readonly CampaignCharacter[];
  isDM: boolean;
  onCast: (beast: MonsterContent, targetId: string) => Promise<void>;
  onClose: () => void;
}) {
  const ids = { target: useId(), search: useId() };
  const beasts = useBeasts();
  const [targetId, setTargetId] = useState(
    roster.find((c) => c.id !== casterId)?.id ?? casterId,
  );
  const [search, setSearch] = useState("");
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const target = roster.find((c) => c.id === targetId);
  const options = polymorphBeasts(beasts, target?.level ?? 1, search);
  const chosen = options.find((b) => b.key === pickedKey) ?? null;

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
            <Label htmlFor={ids.target}>Target</Label>
            <NativeSelect
              id={ids.target}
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
          <div className="space-y-1.5">
            <Label htmlFor={ids.search}>Search Beasts</Label>
            <Input id={ids.search} value={search} onChange={(e) => setSearch(e.target.value)} />
            <p className="text-xs text-muted-foreground">
              CR {target?.level ?? 1} or lower, {target?.name ?? "the target"}&apos;s level.
            </p>
          </div>
          <ul className="max-h-72 space-y-1 overflow-y-auto">
            {options.slice(0, SHOWN).map((b) => (
              <li key={b.key}>
                <button
                  type="button"
                  aria-pressed={chosen?.key === b.key}
                  onClick={() => setPickedKey(b.key)}
                  className={`flex min-h-14 w-full flex-col items-start gap-0.5 border px-3 py-2 text-left ${
                    chosen?.key === b.key ? "border-primary bg-muted" : "border-transparent hover:bg-muted/50"
                  }`}
                >
                  <span className="text-sm font-semibold">{b.name}</span>
                  <span className="text-xs text-muted-foreground">{formHint(b)}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">
            When it takes effect it spends a level 4 or higher spell slot and the caster&apos;s
            Concentration. The target gets Temporary Hit Points equal to the Beast&apos;s HP.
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
          <Button className="h-11" disabled={!chosen || busy} onClick={() => void cast()}>
            {isDM ? "Cast it" : "Ask the DM"}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
