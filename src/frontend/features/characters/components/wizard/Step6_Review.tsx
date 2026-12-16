import { initialsOf } from "@/lib/initials";
import { Button } from "@/core/components/ui/button";
import { Separator } from "@/core/components/ui/separator";
import { Avatar, AvatarImage, AvatarFallback } from "@/core/components/ui/avatar";
import type { BuiltCharacter, RulesetIndex } from "@/lib/ruleset/engine";
import { GrantSummary } from "../choices/GrantSummary";
import { nameOf } from "../../lib/grantLabels";
import { startingHitPoints } from "../../lib/createCharacter";
import { deriveStats, passiveScore } from "../../types/character.types";
import { withBonuses } from "../../types/wizard.types";
import type { WizardState } from "../../types/wizard.types";
import { abilityModifier, formatModifier } from "@/lib/abilityScore";
import { AddOnSlot } from "@/core/addons/AddOnSlot";
import { useCampaign } from "@/core/context/CampaignContext";

const ABILITY_LABELS = ["STR", "DEX", "CON", "INT", "WIS", "CHA"] as const;
const ABILITIES = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
] as const;

function mod(score: number) {
  return formatModifier(abilityModifier(score));
}

function ScoreGrid({ scores }: { scores: Record<(typeof ABILITIES)[number], number> }) {
  return (
    <div className="grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
      {ABILITIES.map((ability, i) => (
        <div key={ability} className="rounded-lg border bg-card p-2">
          <div className="text-xs font-semibold text-muted-foreground">{ABILITY_LABELS[i]}</div>
          <div className="mt-1 text-xl font-bold">{scores[ability]}</div>
          <div className="text-xs text-muted-foreground">{mod(scores[ability])}</div>
        </div>
      ))}
    </div>
  );
}

interface Props {
  state: WizardState;
  onCommit: () => void;
  loading: boolean;
  error: string | null;
  ruleset: RulesetIndex;
  built: BuiltCharacter;
  addOnChoices: AddOnChoices;
  onAddOnChoice: (addonId: string, choice: unknown) => void;
}

/** Each add-on's choice in the creator, kept until the character exists (0079). */
export type AddOnChoices = Record<string, unknown>;

/** The campaign's add-ons can ask for a choice here (add-on base R1). */
function AddOnCreatorStep({
  characterName,
  choices,
  onChoice,
}: {
  characterName: string;
  choices: AddOnChoices;
  onChoice: (addonId: string, choice: unknown) => void;
}) {
  // A new character joins the current campaign.
  const { campaign } = useCampaign();
  if (!campaign) return null;
  const base = { campaignId: campaign.id, characterName, choice: undefined, setChoice: () => undefined };
  return (
    <AddOnSlot
      name="creatorStep"
      props={base}
      propsFor={(id) => ({
        ...base,
        choice: choices[id],
        setChoice: (choice) => onChoice(id, choice),
      })}
    />
  );
}

export function Step6_Review({
  state,
  onCommit,
  loading,
  error,
  ruleset,
  built,
  addOnChoices,
  onAddOnChoice,
}: Props) {
  const final = withBonuses(state.baseAbilityScores, built.abilityBonuses);
  const derived = deriveStats(final, 1);
  const passivePerception = passiveScore(
    final,
    derived.proficiencyBonus,
    "Perception",
    Object.entries(built.skills).flatMap(([key, g]) =>
      g ? [{ skill: nameOf(ruleset, "skill", key), is_expertise: g.expertise }] : [],
    ),
  );
  const hp = startingHitPoints(built, final.constitution);

  const initials = initialsOf(state.name);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Avatar className="h-20 w-20 border-2 border-border">
          {state.portraitPreviewUrl ? (
            <AvatarImage
              src={state.portraitPreviewUrl}
              alt={state.name}
              className="object-cover"
            />
          ) : null}
          <AvatarFallback className="text-xl">{initials}</AvatarFallback>
        </Avatar>
        <div>
          <h2 className="text-2xl font-bold">{state.name}</h2>
          <p className="text-muted-foreground">
            {nameOf(ruleset, "species", state.species)}{" "}
            {nameOf(ruleset, "class", state.characterClass)}
          </p>
          <p className="text-sm text-muted-foreground">
            {nameOf(ruleset, "background", state.background)}
            {state.alignment ? ` · ${state.alignment}` : ""}
          </p>
        </div>
      </div>

      <Separator />

      {/* Ability scores */}
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Ability Scores
        </h3>
        <ScoreGrid scores={final} />
        <p className="mt-2 text-xs text-muted-foreground">
          Method: {state.abilityScoreMethod.replace("_", " ")} · includes your
          background and feat increases
        </p>
      </div>

      <Separator />

      {/* Derived stats */}
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Derived Stats
        </h3>
        <div className="grid grid-cols-3 gap-3 text-center sm:grid-cols-5">
          {(
            [
              ["Hit Points", String(hp)],
              ["Speed", `${String(built.speed)} ft`],
              ["Prof. Bonus", `+${String(derived.proficiencyBonus)}`],
              ["Initiative", mod(final.dexterity)],
              ["Passive Perc.", String(passivePerception)],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-lg border bg-card p-3">
              <div className="text-xs text-muted-foreground">{label}</div>
              <div className="text-lg font-bold">{value}</div>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          What you get
        </h3>
        <GrantSummary built={built} ruleset={ruleset} />
      </div>

      {state.backstory && (
        <>
          <Separator />
          <div>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Backstory
            </h3>
            <p className="line-clamp-4 whitespace-pre-wrap text-sm text-muted-foreground">
              {state.backstory}
            </p>
          </div>
        </>
      )}

      <AddOnCreatorStep
        characterName={state.name}
        choices={addOnChoices}
        onChoice={onAddOnChoice}
      />

      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <Button className="w-full" size="lg" onClick={onCommit} disabled={loading}>
        {loading ? "Creating Character…" : "Create Character"}
      </Button>
    </div>
  );
}
