import { useId, useState } from "react";
import { Shapes } from "lucide-react";
import {
  Button,
  Checkbox,
  Label,
  useBeasts,
  useCampaignDruids,
  type CampaignCharacter,
  type SlotProps,
} from "@/addons/sdk";
import { blankForm, toggleHidden, type CustomForm } from "./customForms";
import { FormEditorDialog } from "./FormEditorDialog";
import { GOLD, PRESETS, type Preset } from "./presets";
import { useCampaignForms } from "./useCampaignForms";

/** "From Elk · CR 1/4 · Isolde, Corin" */
function formLine(form: CustomForm, druids: readonly CampaignCharacter[], beast?: string) {
  const who = druids.filter((d) => form.granted.includes(d.id)).map((d) => d.name);
  return [
    form.from ? `From ${beast ?? form.from}` : "From scratch",
    `CR ${form.block.cr}`,
    who.length > 0 ? who.join(", ") : "nobody yet",
  ].join(" · ");
}

/**
 * The campaign's forms, for the DM (plan R4; decisions 0062–0064): custom
 * forms to make, edit and grant, and the ultimate presets to offer or hide.
 */
export function CampaignFormsPanel({ campaignId, isDM }: SlotProps["campaignPanel"]) {
  const { data, save } = useCampaignForms();
  const druids = useCampaignDruids(campaignId);
  const beasts = useBeasts();
  const beastName = (key: string | null) => beasts.find((b) => b.key === key)?.name;
  const [editing, setEditing] = useState<CustomForm | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!isDM) return null;

  const hide = (p: Preset) => {
    setError(null);
    save(toggleHidden(data, p.id)).catch((e: unknown) => {
      setError(e instanceof Error ? e.message : String(e));
    });
  };

  return (
    <section
      aria-labelledby="wf-campaign-forms"
      className="space-y-3 border border-border p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="wf-campaign-forms" className="flex items-center gap-2 font-semibold">
          <Shapes aria-hidden className="h-4 w-4" />
          Campaign forms
        </h3>
        <Button
          className="h-11"
          onClick={() => setEditing(blankForm(crypto.randomUUID()))}
        >
          New form
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Druids you choose know these forms on top of their own picks. Ultimate forms are
        unlocked for them.
      </p>
      {data.forms.length > 0 && (
        <ul className="space-y-1">
          {data.forms.map((f) => (
            <FormRow
              key={f.id}
              form={f}
              line={formLine(f, druids, beastName(f.from))}
              onEdit={() => setEditing(f)}
            />
          ))}
        </ul>
      )}
      <PresetList hidden={data.hidden} onToggle={hide} />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {editing && (
        <FormEditorDialog
          form={editing}
          isNew={!data.forms.some((f) => f.id === editing.id)}
          druids={druids}
          data={data}
          save={save}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

function FormRow({
  form,
  line,
  onEdit,
}: {
  form: CustomForm;
  line: string;
  onEdit: () => void;
}) {
  const ultimate = form.kind === "ultimate";
  return (
    <li className="flex flex-wrap items-center gap-3 py-1">
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{form.block.name}</span>
        <span className="block text-xs text-muted-foreground">{line}</span>
      </span>
      <span
        className="border px-2 py-0.5 text-xs"
        style={ultimate ? { borderColor: GOLD, color: GOLD } : undefined}
      >
        {ultimate ? "Ultimate" : "Form"}
      </span>
      <Button
        variant="outline"
        size="sm"
        className="h-11"
        aria-label={`Edit ${form.block.name}`}
        onClick={onEdit}
      >
        Edit
      </Button>
    </li>
  );
}

function PresetList({
  hidden,
  onToggle,
}: {
  hidden: readonly string[];
  onToggle: (p: Preset) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-1">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Ultimate presets
      </h4>
      {PRESETS.map((p) => (
        <Label
          key={p.id}
          htmlFor={`${id}-${p.id}`}
          className="flex min-h-11 cursor-pointer items-center gap-3"
        >
          <Checkbox
            id={`${id}-${p.id}`}
            className="h-5 w-5"
            checked={!hidden.includes(p.id)}
            aria-label={`Offer ${p.name}`}
            onCheckedChange={() => onToggle(p)}
          />
          <span className="min-w-0">
            <span className="block text-sm font-medium">{p.name}</span>
            <span className="block text-xs text-muted-foreground">{p.blurb}</span>
          </span>
        </Label>
      ))}
    </div>
  );
}
