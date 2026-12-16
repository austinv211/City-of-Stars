import { useMemo, useReducer, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { buildCharacter } from "@/lib/ruleset/engine";
import { WizardShell } from "../components/wizard/WizardShell";
import { Step1_Identity } from "../components/wizard/Step1_Identity";
import { Step2_Background } from "../components/wizard/Step2_Background";
import { Step3_AbilityScores } from "../components/wizard/Step3_AbilityScores";
import { Step4_Choices } from "../components/wizard/Step4_Choices";
import { Step5_Portrait } from "../components/wizard/Step5_Portrait";
import { Step6_Review, type AddOnChoices } from "../components/wizard/Step6_Review";
import { useCampaign } from "@/core/context/CampaignContext";
import { useCharacterCreatedHooks } from "@/core/addons/useAddOnHooks";
import { useCharacterMutation } from "../hooks/useCharacterMutation";
import { useRuleset } from "../hooks/useRuleset";
import { useRebuildStart } from "../hooks/useRebuildStart";
import { RebuildBanner } from "../components/wizard/RebuildBanner";
import { wizardSelection } from "../lib/createCharacter";
import { wizardReducer, INITIAL_WIZARD_STATE } from "../types/wizard.types";
import type { WizardState } from "../types/wizard.types";

/**
 * Keyed on `?from=`, so leaving a rebuild for a plain "new character" (or
 * another rebuild) starts the creator over instead of keeping the old state.
 */
export default function CharacterCreatePage() {
  const [params] = useSearchParams();
  return <CharacterCreator key={params.get("from") ?? "new"} />;
}

function CharacterCreator() {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(wizardReducer, INITIAL_WIZARD_STATE);
  const { commitCharacter, loading, error } = useCharacterMutation();
  const { ruleset, error: rulesError } = useRuleset();
  const rebuild = useRebuildStart(dispatch);
  const { campaign } = useCampaign();
  const runCreatedHooks = useCharacterCreatedHooks();
  const [addOnChoices, setAddOnChoices] = useState<AddOnChoices>({});

  // Rebuilt on every pick: cheap, and keeps options and grants in step.
  const built = useMemo(
    () =>
      ruleset ? buildCharacter(ruleset, wizardSelection(state), state.decisions) : null,
    [ruleset, state],
  );

  function advance() {
    if (state.step < 6) {
      dispatch({ type: "SET_STEP", step: (state.step + 1) as WizardState["step"] });
    }
  }

  async function handleCommit() {
    if (!ruleset || !built) return;
    try {
      const id = await commitCharacter({ state, ruleset, built });
      if (campaign) {
        await runCreatedHooks({ campaignId: campaign.id, characterId: id }, addOnChoices);
      }
      void navigate(`/characters/${id}`);
    } catch {
      // error is already set in the hook
    }
  }

  if (!ruleset || !built || rebuild.loading) {
    return (
      <WizardShell state={state} dispatch={dispatch}>
        <p
          role={rulesError ? "alert" : "status"}
          className="text-sm text-muted-foreground"
        >
          {rulesError ??
            (rebuild.loading ? "Loading your character…" : "Loading the rules…")}
        </p>
      </WizardShell>
    );
  }

  const common = { state, dispatch, onNext: advance, ruleset };
  return (
    <WizardShell state={state} dispatch={dispatch}>
      {state.rebuild && <RebuildBanner source={state.rebuild} />}
      {state.step === 1 && <Step1_Identity {...common} />}
      {state.step === 2 && <Step2_Background {...common} />}
      {state.step === 3 && <Step3_AbilityScores {...common} />}
      {state.step === 4 && <Step4_Choices {...common} built={built} />}
      {state.step === 5 && <Step5_Portrait {...common} />}
      {state.step === 6 && (
        <Step6_Review
          state={state}
          ruleset={ruleset}
          built={built}
          onCommit={() => void handleCommit()}
          addOnChoices={addOnChoices}
          onAddOnChoice={(id, choice) => setAddOnChoices((c) => ({ ...c, [id]: choice }))}
          loading={loading}
          error={error}
        />
      )}
    </WizardShell>
  );
}
