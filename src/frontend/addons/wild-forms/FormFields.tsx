import { useId, useState } from "react";
import {
  Button,
  Checkbox,
  Input,
  Label,
  NativeSelect,
  Textarea,
  type CampaignDruid,
  type MonsterContent,
} from "@/addons/sdk";
import { limitWarnings, type CustomForm } from "./customForms";
import { formOf, SCORES, SIZES, SPEEDS, type FormDraft } from "./formDraft";

const KINDS: { id: CustomForm["kind"]; label: string }[] = [
  { id: "form", label: "Form" },
  { id: "ultimate", label: "Ultimate, full form" },
];

/** An ordinary Wild Shape form, or an ultimate full form (decision 0063). */
export function KindFields({
  kind,
  onChange,
}: {
  kind: CustomForm["kind"];
  onChange: (kind: CustomForm["kind"]) => void;
}) {
  return (
    <div role="group" aria-labelledby="wf-form-kind" className="space-y-1.5">
      <p id="wf-form-kind" className="text-sm font-medium">
        Kind
      </p>
      <div className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <Button
            key={k.id}
            variant={kind === k.id ? "default" : "outline"}
            className="h-11"
            aria-pressed={kind === k.id}
            onClick={() => onChange(k.id)}
          >
            {k.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

export function SizeField({
  size,
  onChange,
}: {
  size: string;
  onChange: (size: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="wf-form-size">Size</Label>
      <NativeSelect
        id="wf-form-size"
        value={size}
        onChange={(e) => onChange(e.target.value)}
      >
        {SIZES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </NativeSelect>
    </div>
  );
}

function NumberField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

/** CR, AC, HP, the six scores and the speeds in feet. */
export function NumberFields({
  draft,
  set,
}: {
  draft: FormDraft;
  set: (patch: Partial<FormDraft>) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <NumberField
          id={`${id}-cr`}
          label="CR"
          value={draft.cr}
          onChange={(cr) => set({ cr })}
        />
        <NumberField
          id={`${id}-ac`}
          label="AC"
          value={draft.ac}
          onChange={(ac) => set({ ac })}
        />
        <NumberField
          id={`${id}-hp`}
          label="HP"
          value={draft.hp}
          onChange={(hp) => set({ hp })}
        />
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {SCORES.map(([k, label]) => (
          <NumberField
            key={k}
            id={`${id}-${k}`}
            label={label}
            value={draft.scores[k]}
            onChange={(v) => set({ scores: { ...draft.scores, [k]: v } })}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SPEEDS.map(([k, label]) => (
          <NumberField
            key={k}
            id={`${id}-${k}`}
            label={label}
            value={draft.speeds[k]}
            onChange={(v) => set({ speeds: { ...draft.speeds, [k]: v } })}
          />
        ))}
      </div>
    </div>
  );
}

/** The form's attacks, as its Beast gave them, and traits the DM can add or remove. */
export function TraitFields({
  block,
  onChange,
}: {
  block: MonsterContent;
  onChange: (traits: MonsterContent["traits"]) => void;
}) {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const add = () => {
    onChange([...block.traits, { name: name.trim(), desc: desc.trim() }]);
    setName("");
    setDesc("");
  };
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Attacks and traits</p>
      <ul className="space-y-1 text-sm">
        {block.actions.map((a, i) => (
          <li key={`${a.name}-${String(i)}`} className="border border-border p-2">
            <span className="font-semibold">{a.name}.</span> {a.desc}
          </li>
        ))}
        {block.traits.map((t, i) => (
          <li
            key={`${t.name}-${String(i)}`}
            className="flex items-start gap-2 border border-border p-2"
          >
            <span className="min-w-0 flex-1">
              <span className="font-semibold">{t.name}.</span> {t.desc}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-11"
              aria-label={`Remove ${t.name}`}
              onClick={() => onChange(block.traits.filter((_, j) => j !== i))}
            >
              Remove
            </Button>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 sm:grid-cols-[12rem_minmax(0,1fr)_auto] sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="wf-trait-name">Trait name</Label>
          <Input
            id="wf-trait-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="wf-trait-desc">What it does</Label>
          <Textarea
            id="wf-trait-desc"
            rows={1}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </div>
        <Button
          variant="outline"
          className="h-11"
          disabled={!name.trim() || !desc.trim()}
          onClick={add}
        >
          Add trait
        </Button>
      </div>
    </div>
  );
}

/**
 * Who may learn the form. A Druid it breaks Wild Shape's limits for gets a
 * warning; the DM can save it anyway (decision 0062).
 */
export function DruidFields({
  draft,
  druids,
  onChange,
}: {
  draft: FormDraft;
  druids: readonly CampaignDruid[];
  onChange: (granted: string[]) => void;
}) {
  const id = useId();
  const typed = formOf(draft);
  const shape = typeof typed === "string" ? draft.form : typed;
  const granted = draft.form.granted;
  return (
    <div role="group" aria-labelledby={`${id}-who`} className="space-y-1">
      <p id={`${id}-who`} className="text-sm font-medium">
        Who may learn it
      </p>
      {druids.length === 0 && (
        <p className="text-sm text-muted-foreground">No Druids in this campaign yet.</p>
      )}
      {druids.map((d) => {
        const on = granted.includes(d.id);
        const warnings = on ? limitWarnings(shape, d) : [];
        return (
          <div key={d.id}>
            <Label
              htmlFor={`${id}-${d.id}`}
              className="flex min-h-11 cursor-pointer items-center gap-3"
            >
              <Checkbox
                id={`${id}-${d.id}`}
                className="h-5 w-5"
                checked={on}
                onCheckedChange={(v) =>
                  onChange(
                    v === true ? [...granted, d.id] : granted.filter((g) => g !== d.id),
                  )
                }
              />
              <span className="text-sm">
                {d.name}
                <span className="block text-xs text-muted-foreground">
                  Druid, level {d.level}
                </span>
              </span>
            </Label>
            {warnings.map((w) => (
              <p key={w} role="status" className="pl-8 text-sm text-secondary">
                {w}
              </p>
            ))}
          </div>
        );
      })}
    </div>
  );
}
