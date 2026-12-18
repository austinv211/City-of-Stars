import { useId, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  Button,
  Checkbox,
  HYBRID_PREFIX,
  MeterSegments,
  requestedForm,
  useAddOnMechanics,
  useCharacterBasics,
  useFormNames,
  useIsDM,
  WaitingForDm,
  type SlotProps,
} from "@/addons/sdk";
import type { CampaignForms } from "./customForms";
import { isDruid } from "./druids";
import { EVOLUTION, meta, type FormArtData } from "./meta";
import { GOLD, hybridLimbs, PRESETS, presetForm, type Preset } from "./presets";
import { useCampaignForms } from "./useCampaignForms";

/** The ultimate form ability's bundle key (index.ts). */
const ULTIMATE = "ultimate";

type Props = SlotProps["sheetPanel"] & {
  data: FormArtData;
  save: (next: FormArtData) => Promise<void>;
};

/**
 * An ultimate form on offer: a preset, which the DM unlocks here, or a
 * custom form, granted in the campaign's forms (decisions 0063, 0064).
 */
interface Choice {
  id: string;
  form: string;
  label: string;
  blurb: string;
  preset: Preset | null;
  unlocked: boolean;
}

/** The presets the DM didn't hide, then the custom forms granted to this Druid. */
function choicesFor(
  campaign: CampaignForms,
  characterId: string,
  level: number,
  unlocked: readonly string[],
  nameOf: (key: string) => string,
): Choice[] {
  const presets = PRESETS.filter((p) => !campaign.hidden.includes(p.id)).map((p) => {
    const form = presetForm(p.id, level);
    const label = nameOf(form);
    return {
      id: p.id,
      form,
      label,
      blurb: p.blurb,
      preset: p,
      unlocked: unlocked.includes(p.id),
    };
  });
  const custom = campaign.forms
    .filter((f) => f.kind === "ultimate" && f.granted.includes(characterId))
    .map((f) => ({
      id: f.id,
      form: f.block.key,
      label: f.block.name,
      blurb: `${f.block.size} · CR ${f.block.cr} · made by the DM`,
      preset: null,
      unlocked: true,
    }));
  return [...presets, ...custom];
}

/**
 * Ultimate forms (R6; decisions 0059–0061): the DM unlocks presets per
 * character; with Evolution full, the player asks for one and the DM
 * approves. A hybrid lists what its limbs add. Druids only (decision 0087).
 */
export function UltimatePanel({ campaignId, characterId, canEdit, data, save }: Props) {
  const isDM = useIsDM();
  const mech = useAddOnMechanics(campaignId, meta.id);
  const basics = useCharacterBasics(characterId);
  const nameOf = usePresetNames(basics);
  const campaign = useCampaignForms().data;
  const [error, setError] = useState<string | null>(null);
  const unlocked = data.unlocked ?? [];
  const withdraw = (mayWithdraw: boolean) =>
    mayWithdraw ? () => mech.withdraw(ULTIMATE, characterId) : undefined;
  if (
    !basics ||
    !isDruid(basics.className) ||
    mech.loading ||
    !mech.ability(ULTIMATE)
  ) {
    return null;
  }
  const choices = choicesFor(campaign, characterId, basics.level, unlocked, nameOf);
  // With nothing unlocked a player still sees Evolution: the sheet leaves
  // it to this panel (decision 0087).
  const shown = isDM ? choices : choices.filter((c) => c.unlocked);

  const { evolution, needed, max, asked, ready } = ultimateState(
    mech,
    characterId,
    // From Wild Shape the ultimate form replaces it; not one ultimate on another.
    basics.transformation?.kind === "ultimate",
  );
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
      {/* The sheet leaves Evolution to this panel (decision 0087). */}
      <MeterSegments
        label="Evolution"
        value={evolution}
        min={0}
        max={max}
        color="gold"
      />
      <p className="text-sm text-muted-foreground">
        Evolution {evolution} / {max}.{" "}
        {evolution >= needed
          ? "Full: ask the DM for an ultimate form."
          : "It fills by one for each encounter that ends with you in Wild Shape."}
      </p>
      {asked && (
        <WaitingForDm
          label="ultimate form"
          // Only the character's player takes it back (#60).
          onWithdraw={withdraw(canEdit && !isDM)}
        >
          Waiting for the DM to approve {nameOf(asked)}.
        </WaitingForDm>
      )}
      {basics.transformation?.form === `${HYBRID_PREFIX}giant-spider` && (
        <SpiderLimbs basics={basics} />
      )}
      {shown.length > 0 && (
        <ul className="space-y-2">
          {shown.map((c) => (
            <ChoiceRow
              key={c.id}
              choice={c}
              isDM={isDM}
              canBecome={canEdit && c.unlocked}
              ready={ready}
              onToggle={(p, on) => void toggle(p, on)}
              onBecome={() => void become(c.form)}
            />
          ))}
        </ul>
      )}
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

function ChoiceRow(p: {
  choice: Choice;
  isDM: boolean;
  canBecome: boolean;
  ready: boolean;
  onToggle: (preset: Preset, on: boolean) => void;
  onBecome: () => void;
}) {
  const id = useId();
  const { choice, isDM } = p;
  const { preset } = choice;
  return (
    <li className="flex flex-wrap items-center gap-3">
      {isDM && preset && (
        <Checkbox
          id={id}
          className="h-5 w-5"
          checked={choice.unlocked}
          aria-label={`Unlock ${preset.name}`}
          onCheckedChange={(on) => p.onToggle(preset, on === true)}
        />
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{choice.label}</span>
        <span className="block text-xs text-muted-foreground">{choice.blurb}</span>
      </span>
      {p.canBecome && (
        <Button
          variant="outline"
          size="sm"
          className="h-11"
          disabled={!p.ready}
          onClick={p.onBecome}
        >
          Become {choice.label}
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
