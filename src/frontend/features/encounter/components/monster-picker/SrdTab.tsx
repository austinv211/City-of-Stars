import { BookmarkPlus, Loader2, Plus } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { MonsterSearch } from "@/features/dm/components/MonsterSearch";
import { useSrdMonsters } from "@/features/dm/hooks/useSrdMonsters";
import { monsterNpc } from "@/features/dm/lib/srdMonster";
import type { NpcDraft } from "@/features/dm/lib/npcRows";
import type { useMonsterLibrary } from "../../hooks/useMonsterLibrary";

/** The 2024 SRD's monsters: add one, or save it to the campaign library. */
export function SrdTab({
  library,
  onSelect,
}: {
  library: ReturnType<typeof useMonsterLibrary>;
  onSelect: (npc: NpcDraft) => void;
}) {
  const { monsters } = useSrdMonsters();
  return (
    <>
      <MonsterSearch
        monsters={monsters}
        renderActions={(m) => (
          <div className="flex shrink-0 items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              className="h-11 text-xs sm:h-7"
              onClick={() => onSelect(monsterNpc(m))}
              aria-label={`Add ${m.name} to the encounter`}
            >
              <Plus className="mr-1 h-3 w-3" />
              Add
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-11 w-11 p-0 text-xs sm:h-7 sm:w-7"
              disabled={library.busy === m.key}
              onClick={() => void library.saveSrd(m)}
              aria-label={`Save ${m.name} to the campaign library`}
              title="Save to campaign library"
            >
              {library.busy === m.key ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <BookmarkPlus className="h-3 w-3" />
              )}
            </Button>
          </div>
        )}
      />
      <p className="text-xs text-muted-foreground">
        2024 SRD monsters. Use <BookmarkPlus className="inline h-3 w-3" /> to save a
        monster to your campaign library for quick reuse.
      </p>
    </>
  );
}
