import { useId, useState } from "react";
import {
  Button,
  Input,
  Label,
  setDisguise,
  uploadCharacterImage,
  useCharacterBasics,
  type SlotProps,
} from "@/addons/sdk";

/**
 * A disguise (R7, decision 0070): a name others see and maybe a picture.
 * It changes no numbers, so it needs no approval; it ends on a Long Rest.
 */
export function DisguisePanel({ characterId, canEdit }: SlotProps["sheetPanel"]) {
  const basics = useCharacterBasics(characterId);
  const t = basics?.transformation;
  const ids = { name: useId(), art: useId() };
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const putOn = () =>
    run(async () => {
      const art = file ? await uploadCharacterImage(characterId, "disguise", file) : undefined;
      await setDisguise(characterId, { name: name.trim(), ...(art ? { art } : {}) });
      setName("");
      setFile(null);
    });

  if (t?.kind === "disguise") {
    return (
      <Section>
        <p className="text-sm">Disguised as {t.form}</p>
        {canEdit && (
          <Button
            variant="outline"
            className="h-11"
            disabled={busy}
            onClick={() => void run(() => setDisguise(characterId, null))}
          >
            Drop the disguise
          </Button>
        )}
        <Problem error={error} />
      </Section>
    );
  }
  if (!canEdit) return null;
  // One transformation at a time (0070): don't quietly replace a form.
  if (t) {
    return (
      <Section>
        <p className="text-sm text-muted-foreground">
          A disguise can't go over another form. Return to normal first.
        </p>
      </Section>
    );
  }
  return (
    <Section>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor={ids.name}>Name others see</Label>
          <Input
            id={ids.name}
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={ids.art}>Picture (optional)</Label>
          <Input
            id={ids.art}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="h-11"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Only looks change. The party still sees your name, marked; it ends on a Long Rest.
      </p>
      <Button className="h-11" disabled={busy || !name.trim()} onClick={() => void putOn()}>
        Put it on
      </Button>
      <Problem error={error} />
    </Section>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  return (
    <section aria-label="Disguise" className="space-y-2 border border-border p-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Disguise
      </h3>
      {children}
    </section>
  );
}

function Problem({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      {error}
    </p>
  );
}
