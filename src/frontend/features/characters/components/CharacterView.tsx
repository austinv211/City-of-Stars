import { useNavigate } from "react-router";
import { ChevronLeft, Pencil, Lock, RotateCcw } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { Skeleton } from "@/core/components/ui/skeleton";
import { ActiveSurges } from "@/core/components/wildmagic/ActiveSurges";
import { useAuth } from "@/core/context/AuthContext";
import { CharacterSheet } from "./CharacterSheet";
import { CharacterAuditLog } from "./CharacterAuditLog";
import { SheetChoicesProvider } from "../context/SheetChoicesContext";
import { useRuleset } from "../hooks/useRuleset";
import { useWildShape } from "../hooks/useWildShape";
import { WildShapeContext } from "../context/wildShape";
import { ShapeShiftBanner } from "./wildshape/ShapeShiftBanner";
import { useCharacter } from "../hooks/useCharacter";
import { useCharacterDetails } from "../hooks/useCharacterDetails";
import { useEditFlow } from "../hooks/useEditFlow";
import { useEditLock } from "../hooks/useEditLock";
import type { CharacterWithScores } from "../types/character.types";
import { EditBar, UnsavedDialog } from "./EditBar";

interface Props {
  characterId: string | undefined;
  /**
   * player: the character's own page. dm: can edit, force-unlock, and sees
   * the audit log. observer: an admin looking in on a campaign they don't run.
   */
  viewer: "player" | "dm" | "observer";
  /** Where "Back" and the not-found link go; -1 is the previous page. */
  backTo: string | -1;
}

/** A character sheet page with its edit lock, shared by the player and DM routes. */
export function CharacterView({ characterId, viewer, backTo }: Props) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { character, loading, error, reload } = useCharacter(characterId);
  const details = useCharacterDetails(characterId);
  const lock = useEditLock(character, user?.id);
  const rules = useRuleset();

  // The sheet waits for the rules too, so it mounts once with them.
  if (loading || (!rules.ruleset && !rules.error)) return <CharacterViewSkeleton />;

  if (error || !character) {
    return (
      <div className="p-8 text-center">
        <p className="text-destructive">{error ?? "Character not found"}</p>
        <Button
          variant="link"
          onClick={() => void navigate(backTo === -1 ? "/characters" : backTo)}
        >
          Back to characters
        </Button>
      </div>
    );
  }

  return (
    <SheetChoicesProvider
      ruleset={rules.ruleset}
      character={character}
      onChanged={() => {
        void reload();
        details.reloadSpells();
      }}
    >
      <CharacterPage
        character={character}
        viewer={viewer}
        backTo={backTo}
        lock={lock}
        details={details}
        reload={reload}
        userId={user?.id}
      />
    </SheetChoicesProvider>
  );
}

/** Who may do what on this sheet right now. */
function access(
  viewer: Props["viewer"],
  owns: boolean,
  lock: { isEditing: boolean; isLockedByOther: boolean },
  shifted: boolean,
) {
  const isDM = viewer === "dm";
  const isOwn = !isDM && owns;
  return {
    isDM,
    isOwn,
    mayEdit: isOwn || isDM,
    // Shape-shifted, the sheet shows the form, so nothing is edited (decision 0020).
    shifted,
    // The owner starts editing from the pinned bar (decision 0024).
    startFromBar: isOwn && !shifted && !lock.isEditing && !lock.isLockedByOther,
  };
}

interface PageProps extends Omit<Props, "characterId"> {
  character: CharacterWithScores;
  lock: ReturnType<typeof useEditLock>;
  details: ReturnType<typeof useCharacterDetails>;
  reload: () => Promise<unknown>;
  userId: string | undefined;
}

/** The sheet, its edit bar and the unsaved-picks guard (decision 0017). */
function CharacterPage({
  character,
  viewer,
  backTo,
  lock,
  details,
  reload,
  userId,
}: PageProps) {
  const navigate = useNavigate();
  const flow = useEditFlow(lock.isEditing, lock.release);
  const shape = useWildShape(character, () => void reload());
  const { isDM, isOwn, mayEdit, shifted, startFromBar } = access(
    viewer,
    userId === character.owner_id,
    lock,
    shape.form !== null,
  );
  const showBar = flow.showBar || startFromBar;
  const onEdit = startFromBar ? () => void lock.enter() : undefined;

  return (
    <WildShapeContext.Provider
      value={{ ...shape, canShift: mayEdit && !lock.isEditing }}
    >
      <div className="px-4 py-8 sm:px-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              flow.guarded(() => void (backTo === -1 ? navigate(-1) : navigate(backTo)))
            }
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            {isOwn && !lock.isEditing && (
              <Button
                size="sm"
                variant="ghost"
                className="h-11 gap-1.5 sm:h-8"
                title="Start character creation again, keeping name, pictures and story"
                onClick={() => void navigate(`/characters/new?from=${character.id}`)}
              >
                <RotateCcw className="h-4 w-4" />
                Rebuild
              </Button>
            )}
            <EditControls
              lock={lock}
              mayEdit={isDM && !shifted}
              canForceUnlock={isDM}
            />
          </div>
        </div>

        <ActiveSurges characterId={character.id} canEnd={mayEdit} />
        <ShapeShiftBanner />

        {showBar && (
          <EditBar
            sheet={flow.sheet}
            onDone={flow.done}
            onEdit={onEdit}
            editing={lock.isEditing}
            placement="top"
          />
        )}

        <CharacterSheet
          character={shape.shown ?? character}
          inventory={details.inventory}
          attacks={details.attacks}
          spells={details.spells}
          onRefreshInventory={details.reloadInventory}
          onRefreshAttacks={details.reloadAttacks}
          onRefreshSpells={details.reloadSpells}
          onRefreshCharacter={() => void reload()}
          isOwn={isOwn}
          isDM={isDM}
          canEdit={lock.isEditing}
        />

        {showBar && (
          <EditBar
            sheet={flow.sheet}
            onDone={flow.done}
            onEdit={onEdit}
            editing={lock.isEditing}
            placement="bottom"
          />
        )}
        <UnsavedDialog sheet={flow.sheet} {...flow.dialog} />

        {viewer !== "player" && (
          <div className="mt-6">
            <CharacterAuditLog characterId={character.id} />
          </div>
        )}
      </div>
    </WildShapeContext.Provider>
  );
}

/** Edit / Done, or who holds the lock (and, for the DM, a way to break it). */
function EditControls({
  lock,
  mayEdit,
  canForceUnlock,
}: {
  lock: ReturnType<typeof useEditLock>;
  mayEdit: boolean;
  canForceUnlock: boolean;
}) {
  if (lock.isLockedByOther) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 rounded-md bg-muted/60 px-3 py-1.5 text-sm text-muted-foreground">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>Currently being edited by {lock.editorLabel}</span>
        </div>
        {canForceUnlock && (
          <Button size="sm" variant="outline" onClick={() => void lock.release()}>
            Force Unlock
          </Button>
        )}
      </div>
    );
  }
  // While editing, Done Editing lives in the pinned bar; so does the owner's Edit.
  if (!mayEdit || lock.isEditing) return null;
  return (
    <Button
      size="sm"
      variant="outline"
      className="gap-1.5"
      onClick={() => void lock.enter()}
    >
      <Pencil className="h-4 w-4" />
      Edit Character
    </Button>
  );
}

function CharacterViewSkeleton() {
  return (
    <div className="space-y-6 px-4 py-8 sm:px-6">
      <Skeleton className="h-8 w-24" />
      <div className="flex items-start gap-6">
        <Skeleton className="h-32 w-32 rounded-full" />
        <div className="flex-1 space-y-3 pt-1">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}
