import { useState } from "react";
import { BookOpen, Plus } from "lucide-react";
import { Badge } from "@/core/components/ui/badge";
import { Button } from "@/core/components/ui/button";
import { Input } from "@/core/components/ui/input";
import { Separator } from "@/core/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/components/ui/tabs";
import { useCampaign } from "@/core/context/CampaignContext";
import type { NpcDraft } from "@/features/dm/lib/npcRows";
import { useMonsterLibrary } from "../hooks/useMonsterLibrary";
import { customMonsterNpc, type CustomMonster } from "../lib/customMonster";
import { CustomMonsterForm } from "./monster-picker/CustomMonsterForm";
import { LibraryList } from "./monster-picker/LibraryList";
import { SrdTab } from "./monster-picker/SrdTab";

export type { CustomMonster } from "../lib/customMonster";

interface Props {
  customMonsters: CustomMonster[];
  onSelect: (npc: NpcDraft) => void;
  onLibraryChange: () => void;
}

/** The DM's monster picker: the campaign library and the 2024 SRD (#61). */
export function MonsterPicker({ customMonsters, onSelect, onLibraryChange }: Props) {
  const { campaign } = useCampaign();
  const library = useMonsterLibrary(campaign?.id, onLibraryChange);
  const [filter, setFilter] = useState("");
  const [adding, setAdding] = useState(false);

  const query = filter.trim().toLowerCase();
  const shown = query
    ? customMonsters.filter((m) => m.name.toLowerCase().includes(query))
    : customMonsters;

  return (
    <Tabs defaultValue="library">
      <TabsList className="w-full">
        <TabsTrigger value="library" className="flex-1">
          <BookOpen className="mr-1.5 h-3 w-3" />
          Campaign Library
          {customMonsters.length > 0 && (
            <Badge variant="secondary" className="ml-1.5 text-xs">
              {customMonsters.length}
            </Badge>
          )}
        </TabsTrigger>
        <TabsTrigger value="dnd" className="flex-1">
          2024 SRD
        </TabsTrigger>
      </TabsList>

      <TabsContent value="library" className="mt-2 space-y-3">
        <div className="flex items-center gap-2">
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter monsters…"
            className="flex-1"
          />
          <Button variant="outline" size="sm" onClick={() => setAdding((v) => !v)}>
            <Plus className="mr-1 h-3 w-3" />
            Custom
          </Button>
        </div>
        {adding && (
          <CustomMonsterForm
            saving={library.busy === "custom"}
            onSave={async (m) => {
              if (!m.name.trim()) return;
              await library.addCustom(m);
              setAdding(false);
            }}
            onCancel={() => setAdding(false)}
          />
        )}
        <Separator />
        <LibraryList
          monsters={shown}
          emptyLibrary={customMonsters.length === 0}
          onAdd={(m) => onSelect(customMonsterNpc(m))}
          onRemove={(id) => void library.remove(id)}
        />
      </TabsContent>

      <TabsContent value="dnd" className="mt-2 space-y-3">
        <SrdTab library={library} onSelect={onSelect} />
      </TabsContent>
    </Tabs>
  );
}
