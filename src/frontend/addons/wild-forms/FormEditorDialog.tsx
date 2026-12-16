import { useState } from "react";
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
  useBeasts,
  type CampaignDruid,
} from "@/addons/sdk";
import {
  blankForm,
  formFrom,
  removeForm,
  upsertForm,
  type CampaignForms,
  type CustomForm,
} from "./customForms";
import { draftOf, formOf, refill, SIZES, type FormDraft } from "./formDraft";
import { DruidFields, KindFields, NumberFields, TraitFields } from "./FormFields";

const SCRATCH = "";

/**
 * Making or editing one campaign form (plan R4; decisions 0062–0064). It
 * starts from an SRD Beast or from scratch; changing the start refills the
 * stats. Breaking a Druid's Wild Shape limits warns but saves.
 */
export function FormEditorDialog({
  form,
  isNew,
  druids,
  data,
  save,
  onClose,
}: {
  form: CustomForm;
  isNew: boolean;
  druids: readonly CampaignDruid[];
  data: CampaignForms;
  save: (next: CampaignForms) => Promise<void>;
  onClose: () => void;
}) {
  const beasts = useBeasts();
  const [draft, setDraft] = useState<FormDraft>(() => draftOf(form));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<FormDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const setForm = (patch: Partial<CustomForm>) =>
    setDraft((d) => ({ ...d, form: { ...d.form, ...patch } }));

  const startFrom = (key: string) => {
    const beast = beasts.find((b) => b.key === key);
    const id = draft.form.id;
    setDraft((d) => refill(d, beast ? formFrom(id, beast) : blankForm(id)));
  };

  async function commit(next: CampaignForms) {
    setBusy(true);
    setError(null);
    try {
      await save(next);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function submit() {
    const next = formOf(draft);
    if (typeof next === "string") setError(next);
    else void commit(upsertForm(data, next));
  }

  return (
    <ResponsiveDialog open onOpenChange={(open) => !open && onClose()}>
      <ResponsiveDialogContent className="sm:max-w-2xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {isNew ? "New form" : `Edit ${form.block.name}`}
          </ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="wf-form-name">Name</Label>
              <Input
                id="wf-form-name"
                value={draft.name}
                onChange={(e) => set({ name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wf-form-from">Starts from</Label>
              <NativeSelect
                id="wf-form-from"
                value={draft.form.from ?? SCRATCH}
                onChange={(e) => startFrom(e.target.value)}
              >
                <option value={SCRATCH}>From scratch</option>
                {beasts.map((b) => (
                  <option key={b.key} value={b.key}>
                    {b.name} (CR {b.cr})
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>
          <KindFields kind={draft.form.kind} onChange={(kind) => setForm({ kind })} />
          <div className="space-y-1.5">
            <Label htmlFor="wf-form-size">Size</Label>
            <NativeSelect
              id="wf-form-size"
              value={draft.size}
              onChange={(e) => set({ size: e.target.value })}
            >
              {SIZES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </NativeSelect>
          </div>
          <NumberFields draft={draft} set={set} />
          <TraitFields
            block={draft.form.block}
            onChange={(traits) => setForm({ block: { ...draft.form.block, traits } })}
          />
          <DruidFields
            draft={draft}
            druids={druids}
            onChange={(granted) => setForm({ granted })}
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          {!isNew && (
            <Button
              variant="destructive"
              className="h-11 sm:mr-auto"
              disabled={busy}
              onClick={() => void commit(removeForm(data, form.id))}
            >
              Delete form
            </Button>
          )}
          <Button variant="outline" className="h-11" onClick={onClose}>
            Cancel
          </Button>
          <Button className="h-11" disabled={busy} onClick={submit}>
            Save form
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
