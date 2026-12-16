import { useId, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  Button,
  Checkbox,
  HYBRID_PREFIX,
  requestedForm,
  useAddOnMechanics,
  useCharacterBasics,
  useFormNames,
  useIsDM,
  type SlotProps,
} from "@/addons/sdk";
import { meta, type FormArtData } from "./meta";
import { GOLD, hybridLimbs, PRESETS, presetForm, type Preset } from "./presets";

/** The bundle's keys (index.ts). */
const EVOLUTION = "evolution";
const ULTIMATE = "ultimate";

type Props = SlotProps["sheetPanel"] & {
  data: FormArtData;
  save: (next: FormArtData) => Promise<void>;
};

/**
 * Ultimate forms (R6; decisions 0059–0061): the DM unlocks presets per
 * character; with Evolution full, the player asks for one and the DM
 * approves. A hybrid lists what its limbs add.
 */
export function UltimatePanel({ campaignId, characterId, canEdit, data, save }: Props) {
  const isDM = useIsDM();
  const mech = useAddOnMechanics(campaignId, meta.id);
  const basics = useCharacterBasics(characterId);
  const nameOf = usePresetNames(basics);
  const [error, setError] = useState<string | null>(null);
  const unlocked = data.unlocked ?? [];
  if (!basics || mech.loading || !mech.ability(ULTIMATE)) return null;
  if (!isDM && unlocked.length === 0) return null;

  const { evolution, needed, max, asked, ready } = ultimateState(
    mech,
    characterId,
    // From Wild Shape the ultimate form replaces it; not one ultimate on another.
    basics.transformation?.kind === "ultimate",
  );
  const shown = isDM ? PRESETS : PRESETS.filter((p) => unlocked.includes(p.id));

  async function act(work: () => Promise<unknown>) {
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  const toggle = (p: Preset, on: boolean) =>
    act(() =>
      save({
        ...data,
        unlocked: on ? [...unlocked, p.id] : unlocked.filter((id) => id !== p.id),
      }),
    );

  const become = (form: string) =>
    act(() =>
      mech.use(ULTIMATE, characterId, { transformation: { kind: "ultimate", form } }),
    );

  return (
    <section aria-label="Ultimate forms" className="space-y-3 border border-border p-3">
      <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <Sparkles aria-hidden className="h-3.5 w-3.5" style={{ color: GOLD }} />
        Ultimate forms
      </h3>
      <p className="text-sm text-muted-foreground">
        Evolution {evolution} / {max}.{" "}
        {evolution >= needed
          ? "Full: ask the DM for an ultimate form."
          : "It fills by one for each encounter that ends with you in Wild Shape."}
      </p>
      {asked && (
        <p className="text-sm font-medium">
          Waiting for the DM to approve {nameOf(asked)}.
        </p>
      )}
      {basics.transformation?.form === `${HYBRID_PREFIX}giant-spider` && (
        <SpiderLimbs basics={basics} />
      )}
      <ul className="space-y-2">
        {shown.map((p) => {
          const form = presetForm(p.id, basics.level);
          return (
            <PresetRow
              key={p.id}
              preset={p}
              label={nameOf(form)}
              isDM={isDM}
              unlocked={unlocked.includes(p.id)}
              canBecome={canEdit && unlocked.includes(p.id)}
              ready={ready}
              onToggle={(on) => void toggle(p, on)}
              onBecome={() => void become(form)}
            />
          );
        })}
      </ul>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}

/** Names for the presets' forms at the character's level, and the current form. */
function usePresetNames(basics: ReturnType<typeof useCharacterBasics>) {
  const level = basics?.level ?? 1;
  return useFormNames([
    ...PRESETS.map((p) => presetForm(p.id, level)),
    basics?.transformation?.form,
  ]);
}

/** Where the character stands: Evolution, what it needs, and any open request. */
function ultimateState(
  mech: ReturnType<typeof useAddOnMechanics>,
  characterId: string,
  inUltimate: boolean,
) {
  const evolution = mech.value(EVOLUTION, characterId);
  const needed = mech.ability(ULTIMATE)?.requires_value ?? 10;
  const request = mech.openRequest(ULTIMATE, characterId);
  return {
    evolution,
    needed,
    max: mech.meter(EVOLUTION)?.max_value ?? needed,
    asked: requestedForm(request?.details)?.form ?? null,
    ready: evolution >= needed && !request && !inUltimate,
  };
}

function PresetRow(p: {
  preset: Preset;
  label: string;
  isDM: boolean;
  unlocked: boolean;
  canBecome: boolean;
  ready: boolean;
  onToggle: (on: boolean) => void;
  onBecome: () => void;
}) {
  const id = useId();
  return (
    <li className="flex flex-wrap items-center gap-3">
      {p.isDM && (
        <Checkbox
          id={id}
          className="h-5 w-5"
          checked={p.unlocked}
          aria-label={`Unlock ${p.preset.name}`}
          onCheckedChange={(on) => p.onToggle(on === true)}
        />
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{p.label}</span>
        <span className="block text-xs text-muted-foreground">{p.preset.blurb}</span>
      </span>
      {p.canBecome && (
        <Button
          variant="outline"
          size="sm"
          className="h-11"
          disabled={!p.ready}
          onClick={p.onBecome}
        >
          Become {p.label}
        </Button>
      )}
    </li>
  );
}

/** What the giant spider's limbs add, from the character's own numbers (decision 0061). */
function SpiderLimbs({
  basics,
}: {
  basics: { walkSpeed: number; wisdomMod: number; proficiency: number };
}) {
  const limbs = hybridLimbs(basics);
  return (
    <section
      aria-label="Giant spider limbs"
      className="space-y-1 border p-2 text-sm"
      style={{ borderColor: GOLD }}
    >
      <p>Climb {limbs.climb} ft.</p>
      {limbs.traits.map((t) => (
        <p key={t.name}>
          <span className="font-semibold">{t.name}.</span> {t.text}
        </p>
      ))}
      <p>
        <span className="font-semibold">Bite.</span> +{limbs.bite.toHit} to hit,{" "}
        {limbs.bite.damage}.
      </p>
      <p>
        <span className="font-semibold">Web (Recharge {limbs.web.recharge}).</span> DC{" "}
        {limbs.web.dc} Dexterity save, one creature within 60 ft., or it&apos;s
        Restrained.
      </p>
    </section>
  );
}
