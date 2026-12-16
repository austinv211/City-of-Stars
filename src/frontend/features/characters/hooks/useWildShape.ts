import { useMemo, useState } from "react";
import { grantedForms, useAddOnForms } from "@/core/addons/addOnForms";
import { errorMessage } from "@/lib/errorMessage";
import { useAuth } from "@/core/context/AuthContext";
import { useCampaign } from "@/core/context/CampaignContext";
import { inForm, shapeShiftUpdate, transformed } from "../lib/shapeShift";
import {
  encounterTurn,
  saveForm,
  spendBonusAction,
  spendWildShapeUse,
  wildShapeUses,
} from "../lib/wildShapeApi";
import { durationHours, whyCantShift } from "../lib/wildShapeRules";
import type { CharacterWithScores } from "../types/character.types";
import { useFormBlocks } from "./useFormBlocks";

/**
 * Shape-shifting into a known form and back (decision 0020), by the 2024
 * rules (plan wild-forms-addon R1). `shown` is the character as the sheet
 * should display it: in its form while shape-shifted. A DM ending a form
 * isn't held to the Druid's turn.
 */
export function useWildShape(
  character: CharacterWithScores | null,
  onChanged: () => void,
  { asDM = false }: { asDM?: boolean } = {},
) {
  const { user } = useAuth();
  const { campaign, activeEncounterId } = useCampaign();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Wild Shape, an ultimate form (decision 0061) or Polymorph (0069): a
  // hybrid has no stat block. A disguise's name isn't a form (0070).
  const change = transformed(character);
  const key = change?.statBlock ?? null;
  const shownKey = change ? (character?.transformation?.form ?? null) : null;
  const blocks = useFormBlocks([shownKey]);
  const form = key ? blocks.block(key) : null;
  const label = shownKey ? blocks.label(shownKey) : null;
  const shown = useMemo(
    () => (character && form ? inForm(character, form) : character),
    [character, form],
  );
  const addOnForms = useAddOnForms();
  const granted = useMemo(
    () => (character ? grantedForms(addOnForms, character.id, "form") : []),
    [addOnForms, character],
  );

  async function write(work: (c: CharacterWithScores) => Promise<string | null>) {
    if (!character) return;
    setBusy(true);
    setError(null);
    try {
      const problem = await work(character);
      if (problem) setError(problem);
      else onChanged();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  /** Checks the rules, then spends the Bonus Action in an encounter. */
  async function checked(
    c: CharacterWithScores,
    leaving: boolean,
    change: () => Promise<void>,
  ) {
    const inCampaign = c.campaign_id === campaign?.id;
    const turn =
      inCampaign && !asDM ? await encounterTurn(activeEncounterId, c.id) : null;
    const use = leaving ? null : await wildShapeUses(c.id);
    const problem = whyCantShift(
      {
        usesLeft: use?.current ?? null,
        encounter: turn,
        conditions: c.conditions,
        hp: c.hp_current ?? 0,
      },
      leaving,
    );
    if (problem && !(asDM && leaving)) return problem;
    if (use) await spendWildShapeUse(use);
    await change();
    if (turn) await spendBonusAction(turn.participantId);
    return null;
  }

  return {
    form,
    /** Wild Shape or an ultimate form, with or without a stat block. */
    change,
    /** The form's display name: "Wolf", "Giant Spider hybrid". */
    label,
    /** Forms an add-on's DM granted, known on top of the Druid's picks (0064). */
    granted,
    shown,
    busy,
    error,
    /** "Lasts up to N hours" (R1b). */
    hours: character ? durationHours(character.level) : 0,
    shift: (formKey: string) =>
      write((c) =>
        checked(c, false, () =>
          saveForm(c.id, shapeShiftUpdate(c, formKey, c.level, user?.id ?? null)),
        ),
      ),
    // Polymorph isn't Wild Shape: ending it spends no Bonus Action (0069).
    revert: () =>
      write((c) =>
        c.transformation?.kind === "polymorph"
          ? saveForm(c.id, { transformation: null }).then(() => null)
          : checked(c, true, () => saveForm(c.id, { transformation: null })),
      ),
  };
}

export type WildShape = ReturnType<typeof useWildShape>;
