import { useId, useState } from "react";
import {
  Button,
  uploadCharacterImage,
  useCharacterAddOnData,
  useKnownForms,
  type KnownForm,
  type SlotProps,
} from "@/addons/sdk";
import { groupOf } from "./groups";
import { meta, NO_ART, type FormArtData } from "./meta";

/**
 * A picture for each known form (R3, decision 0058). A form without one
 * shows its creature group's icon (decision 0057).
 */
export function FormArtPanel({ characterId, canEdit }: SlotProps["sheetPanel"]) {
  const forms = useKnownForms(characterId);
  const { data, save } = useCharacterAddOnData<FormArtData>(meta, characterId, NO_ART);
  const [error, setError] = useState<string | null>(null);
  if (forms.length === 0) return null;

  async function setArt(form: KnownForm, file: File | null) {
    setError(null);
    try {
      const others = Object.entries(data.art).filter(([key]) => key !== form.key);
      const art = file
        ? {
            ...data.art,
            [form.key]: await uploadCharacterImage(
              characterId,
              `form-${form.key}`,
              file,
            ),
          }
        : Object.fromEntries(others);
      await save({ ...data, art });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <section aria-label="Form art" className="space-y-2 border border-border p-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Form art
      </h3>
      <ul className="space-y-2">
        {forms.map((form) => (
          <FormArtRow
            key={form.key}
            form={form}
            url={data.art[form.key]}
            canEdit={canEdit}
            onPick={(file) => void setArt(form, file)}
          />
        ))}
      </ul>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}

function FormArtRow({
  form,
  url,
  canEdit,
  onPick,
}: {
  form: KnownForm;
  url: string | undefined;
  canEdit: boolean;
  onPick: (file: File | null) => void;
}) {
  const inputId = useId();
  const group = groupOf(form.key);
  const hue = String(group.hue);
  return (
    <li className="flex flex-wrap items-center gap-3">
      <span
        className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border"
        style={{
          borderColor: `oklch(0.55 0.1 ${hue})`,
          background: `oklch(0.22 0.04 ${hue})`,
        }}
      >
        {url ? (
          <img src={url} alt="" className="h-full w-full object-cover" />
        ) : (
          <group.Icon
            aria-hidden
            className="h-7 w-7"
            style={{ color: `oklch(0.82 0.11 ${hue})` }}
          />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{form.name}</span>
        <span className="block text-xs text-muted-foreground">
          {url ? "Your picture" : `${group.name} icon`}
        </span>
      </span>
      {canEdit && (
        <>
          <label
            htmlFor={inputId}
            className="inline-flex h-11 cursor-pointer items-center border border-input px-3 text-sm font-medium focus-within:ring-2 focus-within:ring-ring hover:bg-accent"
          >
            Set picture<span className="sr-only"> for {form.name}</span>
            <input
              id={inputId}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) onPick(file);
              }}
            />
          </label>
          {url && (
            <Button
              variant="ghost"
              size="sm"
              className="h-11"
              aria-label={`Remove the ${form.name} picture`}
              onClick={() => {
                onPick(null);
              }}
            >
              Remove
            </Button>
          )}
        </>
      )}
    </li>
  );
}
