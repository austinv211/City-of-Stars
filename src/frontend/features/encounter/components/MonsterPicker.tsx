import { useState } from "react";
import { Input } from "@/core/components/ui/input";
import { Textarea } from "@/core/components/ui/textarea";
import { Button } from "@/core/components/ui/button";
import { Badge } from "@/core/components/ui/badge";
import { Label } from "@/core/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/components/ui/tabs";
import { Separator } from "@/core/components/ui/separator";
import { Loader2, Plus, Trash2, BookOpen, BookmarkPlus } from "lucide-react";
import { useCampaign } from "@/core/context/CampaignContext";
import { formatModifier } from "@/lib/abilityScore";
import { MonsterSearch } from "@/features/dm/components/MonsterSearch";
import { useSrdMonsters } from "@/features/dm/hooks/useSrdMonsters";
import { monsterNpc } from "@/features/dm/lib/srdMonster";
import { useMonsterLibrary, type QuickMonster } from "../hooks/useMonsterLibrary";
import type { NpcDraft } from "@/features/dm/hooks/useEncounterManager";
import type { MonsterAction, MonsterSpecialAbility } from "@/features/encounter/types/encounter.types";

export interface CustomMonster {
  id: string;
  name: string;
  size?: string;
  hp: number;
  ac: number;
  default_initiative: number;
  str_score?: number;
  dex_score?: number;
  con_score?: number;
  int_score?: number;
  wis_score?: number;
  cha_score?: number;
  actions?: unknown;
  special_abilities?: unknown;
  legendary_actions?: unknown;
  damage_resistances?: string[];
  damage_immunities?: string[];
  description?: string | null;
  portrait_url?: string | null;
}

const BLANK_MONSTER: QuickMonster = { name: "", hp: 10, ac: 12, default_initiative: 0, description: "" };

interface Props {
  customMonsters: CustomMonster[];
  onSelect: (npc: NpcDraft) => void;
  onLibraryChange: () => void;
}

export function MonsterPicker({ customMonsters, onSelect, onLibraryChange }: Props) {
  const { campaign } = useCampaign();

  const { monsters: srdMonsters } = useSrdMonsters();
  const library = useMonsterLibrary(campaign?.id, onLibraryChange);

  // Library filter
  const [libraryFilter, setLibraryFilter] = useState("");

  // Add custom monster form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMonster, setNewMonster] = useState<QuickMonster>(BLANK_MONSTER);

  async function addCustomMonster() {
    if (!newMonster.name.trim()) return;
    await library.addCustom(newMonster);
    setNewMonster(BLANK_MONSTER);
    setShowAddForm(false);
  }

  const filteredLibrary = libraryFilter.trim()
    ? customMonsters.filter((m) =>
        m.name.toLowerCase().includes(libraryFilter.toLowerCase())
      )
    : customMonsters;

  return (
    <Tabs defaultValue="library">
      <TabsList className="w-full">
        <TabsTrigger value="library" className="flex-1">
          <BookOpen className="h-3 w-3 mr-1.5" />
          Campaign Library
          {customMonsters.length > 0 && (
            <Badge variant="secondary" className="ml-1.5 text-xs">{customMonsters.length}</Badge>
          )}
        </TabsTrigger>
        <TabsTrigger value="dnd" className="flex-1">2024 SRD</TabsTrigger>
      </TabsList>

      {/* ── Campaign Library Tab ─────────────────────────────────────────────── */}
      <TabsContent value="library" className="space-y-3 mt-2">
        <div className="flex items-center gap-2">
          <Input
            value={libraryFilter}
            onChange={(e) => setLibraryFilter(e.target.value)}
            placeholder="Filter monsters…"
            className="flex-1"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAddForm((v) => !v)}
          >
            <Plus className="h-3 w-3 mr-1" />
            Custom
          </Button>
        </div>

        {showAddForm && (
          <div className="border rounded-lg p-3 space-y-3 bg-muted/20">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              New Custom Monster
            </p>
            <div className="space-y-1.5">
              <Label className="text-xs">Name</Label>
              <Input
                value={newMonster.name}
                onChange={(e) => setNewMonster((m) => ({ ...m, name: e.target.value }))}
                placeholder="Monster name"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">HP</Label>
                <Input
                  type="number"
                  min={1}
                  value={newMonster.hp}
                  onChange={(e) => setNewMonster((m) => ({ ...m, hp: parseInt(e.target.value) || 1 }))}
                  className="text-center"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">AC</Label>
                <Input
                  type="number"
                  min={1}
                  value={newMonster.ac}
                  onChange={(e) => setNewMonster((m) => ({ ...m, ac: parseInt(e.target.value) || 1 }))}
                  className="text-center"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Init Mod</Label>
                <Input
                  type="number"
                  value={newMonster.default_initiative}
                  onChange={(e) => setNewMonster((m) => ({ ...m, default_initiative: parseInt(e.target.value) || 0 }))}
                  className="text-center"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Description (optional)</Label>
              <Textarea
                value={newMonster.description}
                onChange={(e) => setNewMonster((m) => ({ ...m, description: e.target.value }))}
                placeholder="Flavor text shown to players…"
                rows={3}
                className="text-xs resize-none"
              />
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => void addCustomMonster()}
                disabled={library.busy === "custom" || !newMonster.name.trim()}
              >
                {library.busy === "custom" ? "Saving…" : "Save to Library"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        <Separator />

        {filteredLibrary.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">
            {customMonsters.length === 0
              ? "No monsters saved yet. Search D&D 5e to add monsters to your library."
              : "No matches"}
          </p>
        ) : (
          <div className="border rounded-md divide-y max-h-56 overflow-y-auto">
            {filteredLibrary.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between px-3 py-2 hover:bg-muted/50"
              >
                <div>
                  <span className="text-sm font-medium">{m.name}</span>
                  <span className="text-xs text-muted-foreground ml-2">
                    HP {m.hp} · AC {m.ac}
                    {m.default_initiative !== 0 && ` · Init ${formatModifier(m.default_initiative)}`}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs"
                    onClick={() =>
                      onSelect({
                        name: m.name,
                        size: m.size,
                        hp: m.hp,
                        ac: m.ac,
                        initiative: m.default_initiative,
                        str_score: m.str_score,
                        dex_score: m.dex_score,
                        con_score: m.con_score,
                        int_score: m.int_score,
                        wis_score: m.wis_score,
                        cha_score: m.cha_score,
                        actions: m.actions as MonsterAction[] | undefined,
                        special_abilities: m.special_abilities as MonsterSpecialAbility[] | undefined,
                        legendary_actions: m.legendary_actions as MonsterSpecialAbility[] | undefined,
                        damage_resistances: m.damage_resistances,
                        damage_immunities: m.damage_immunities,
                        description: m.description ?? undefined,
                        portrait_url: m.portrait_url ?? undefined,
                      })
                    }
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => void library.remove(m.id)}
                    title="Remove from library"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </TabsContent>

      {/* ── D&D 5e SRD Tab ──────────────────────────────────────────────────── */}
      <TabsContent value="dnd" className="space-y-3 mt-2">
        <MonsterSearch
          monsters={srdMonsters}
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
          2024 SRD monsters. Use{" "}
          <BookmarkPlus className="h-3 w-3 inline" />{" "}
          to save a monster to your campaign library for quick reuse.
        </p>
      </TabsContent>
    </Tabs>
  );
}
