import { useMemo } from "react";
import { useAuth } from "@/core/context/AuthContext";
import { useCampaign } from "@/core/context/CampaignContext";
import { useCharacter } from "@/features/characters/hooks/useCharacter";
import { useCharacters } from "@/features/characters/hooks/useCharacters";
import { useCharacterDetails } from "@/features/characters/hooks/useCharacterDetails";
import { useAttackList } from "@/features/characters/hooks/useAttackList";
import type { Character } from "@/features/characters/types/character.types";
import type { EncounterParticipant } from "../types/encounter.types";
import { useDice } from "../context/DiceContext";
import { deriveStage } from "../lib/encounterStage";
import { withLabels } from "../lib/participantLabels";
import { targetInfo } from "../lib/attack";
import { useActiveEncounter } from "./useActiveEncounter";
import { useEncounterEffects } from "./useEncounterEffects";
import { useEncounterEvents } from "./useEncounterEvents";
import { useEncounterParticipants } from "./useEncounterParticipants";
import { usePanelSelection } from "./usePanelSelection";

/**
 * Everything the encounter screen knows and can do, in one object.
 *
 * Moved out of EncounterPage so the page is only "which layout, and what goes
 * in it": the same state now feeds the phone, tablet and desktop layouts, and
 * the regions inside them, without each re-deriving it.
 */
export function useEncounterScreen(playerMode: boolean) {
  const { user, displayName } = useAuth();
  const { campaign, isDM: contextIsDM, activeEncounterId } = useCampaign();
  // playerMode forces player behaviour regardless of campaign role (/encounter).
  const isDM = !playerMode && contextIsDM;
  const active = useActiveEncounter();
  const combat = useEncounterParticipants(activeEncounterId, campaign?.id);
  const effects = useEncounterEffects(activeEncounterId);
  // The event log is the DM's: history and undo.
  const log = useEncounterEvents(activeEncounterId, isDM);
  const { characters, loading: charsLoading } = useCharacters();
  const { history: allHistory } = useDice();

  // Named as the viewer should see them: nicknames, and "Goblin A/B" for twins.
  const participants = useMemo(
    () => withLabels(combat.participants, isDM),
    [combat.participants, isDM],
  );
  const { ownCharacter, ownParticipant } = findOwn(
    isDM,
    user?.id,
    characters,
    participants,
  );
  const ownParticipantId = ownParticipant?.id ?? null;

  const encounter = active.encounter;
  const stage =
    encounter &&
    deriveStage({
      isDM,
      encounter,
      participants,
      ownParticipantId,
      effects: effects.effects,
    });
  const selection = usePanelSelection({
    isDM,
    participants,
    activeId: encounter?.current_participant_id ?? null,
    ownId: ownParticipantId,
    phase: stage?.phase,
  });
  const { panelParticipant, targetParticipant } = selection;

  const { panelCharacter, attacks } = usePanelCharacter(panelParticipant);
  // The viewer's own character with full scores, for the quick reference.
  const { character: ownCharacterFull } = useCharacter(
    isDM ? undefined : ownCharacter?.id,
  );

  const rollDeathSave = useDeathSaveRoll(isDM, participants, combat.applyDeathSaveRoll);
  const forms = useForms(campaign?.id, characters);

  return {
    isDM,
    playerMode,
    forms,
    campaign,
    encounterId: activeEncounterId,
    encounter,
    loading: active.loading,
    endEncounter: active.endEncounter,
    advanceTurn: active.advanceTurn,
    setLairInitiative: active.setLairInitiative,
    combat,
    participants,
    effects,
    history: allHistory.filter((e) => e.encounterId === activeEncounterId),
    log,
    rollDeathSave,

    ownCharacter,
    ownCharacterFull,
    ownParticipant,
    ...viewerRole({
      isDM,
      ownCharacter,
      ownParticipant,
      panelParticipant,
      displayName,
      loading: combat.loading || charsLoading,
    }),

    ...selection,
    panelCharacter,
    attacks,

    ...targeting(isDM, targetParticipant, ownParticipant),

    stage,
  };
}

export type EncounterScreen = ReturnType<typeof useEncounterScreen>;

/** Each character's form, for the portraits (decision 0058). */
function useForms(campaignId: string | undefined, characters: Character[]) {
  return useMemo(
    () => ({
      campaignId: campaignId ?? null,
      forms: new Map(characters.map((c) => [c.id, c.transformation])),
    }),
    [campaignId, characters],
  );
}

/** The selected combatant's character and its attacks, a live row per carried weapon. */
function usePanelCharacter(panelParticipant: EncounterParticipant | null) {
  const characterId = panelParticipant?.character_id ?? undefined;
  const { character: panelCharacter } = useCharacter(characterId);
  const details = useCharacterDetails(characterId);
  const attacks = useAttackList(
    panelCharacter ?? null,
    details.attacks,
    details.inventory,
  );
  return { panelCharacter, attacks };
}

/** What the viewer may do, and whether a player is still waiting for data. */
function viewerRole({
  isDM,
  ownCharacter,
  ownParticipant,
  panelParticipant,
  displayName,
  loading,
}: {
  isDM: boolean;
  ownCharacter: Character | null;
  ownParticipant: EncounterParticipant | null;
  panelParticipant: EncounterParticipant | null;
  displayName: string;
  loading: boolean;
}) {
  return {
    /** Players wait for their own combatant before choosing a screen. */
    waitingForPlayerData: !isDM && loading,
    /** A non-DM with no combatant: can watch and make basic rolls. */
    isSpectator: !isDM && !ownParticipant,
    spectatorName: ownCharacter?.name ?? displayName,
    /** DMs control anyone; players only their own combatant. */
    canControlPanel:
      isDM || (!!panelParticipant && panelParticipant.id === ownParticipant?.id),
  };
}

function targeting(
  isDM: boolean,
  target: EncounterParticipant | null,
  ownParticipant: EncounterParticipant | null,
) {
  return {
    targetId: target?.id ?? null,
    target: target ? targetInfo(isDM, target) : null,
    canTarget: isDM || !!ownParticipant,
  };
}

/**
 * Death saves roll through the dice system so the 3D die and result card
 * show (and broadcast/record); the d20 face then resolves the save.
 */
function useDeathSaveRoll(
  isDM: boolean,
  participants: EncounterParticipant[],
  applyRoll: (participantId: string, total: number) => Promise<unknown>,
) {
  const { campaign, activeEncounterId } = useCampaign();
  const { roll } = useDice();
  return async (participantId: string) => {
    if (!campaign) return;
    const p = participants.find((x) => x.id === participantId);
    const total = await roll({
      campaignId: campaign.id,
      encounterId: activeEncounterId,
      characterName: p?.nickname ?? p?.name ?? "Unknown",
      rolledByDm: isDM,
      diceType: "1d20",
      sides: 20,
      modifier: 0,
      rollType: "Death Save",
      context: { kind: "death_save", actorId: participantId },
    });
    await applyRoll(participantId, total);
  };
}

/**
 * The viewer's own character and its combatant. On the DM route the DM runs
 * the table, so a character they also own doesn't count.
 */
function findOwn(
  isDM: boolean,
  userId: string | undefined,
  characters: Character[],
  participants: EncounterParticipant[],
) {
  const ownCharacter = isDM
    ? null
    : (characters.find((c) => c.owner_id === userId && c.status === "active") ?? null);
  const ownParticipant = ownCharacter
    ? (participants.find((p) => p.character_id === ownCharacter.id) ?? null)
    : null;
  return { ownCharacter, ownParticipant };
}
