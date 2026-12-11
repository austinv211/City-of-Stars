import { useState } from "react";
import { Badge } from "@/core/components/ui/badge";
import { Input } from "@/core/components/ui/input";
import type { SpellContent } from "@/lib/ruleset/schema";
import { searchByName } from "../lib/equipmentCatalog";
import { draftFromSpell, type SpellDraft } from "../lib/spellDraft";

interface Props {
  /** The 2024 SRD spells (decision 0012). */
  spells: readonly SpellContent[];
  onPick: (draft: SpellDraft) => void;
}

const levelLabel = (level: number) =>
  level === 0 ? "Cantrip" : `Level ${String(level)}`;

/** Search the 2024 spells by name; picking one fills the Add Spell form. */
export function SpellSearch({ spells, onPick }: Props) {
  const [query, setQuery] = useState("");
  const results = searchByName(spells, query, 15);
  return (
    <>
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search spells"
        placeholder="e.g. Fire Bolt, Healing Word, Fireball…"
      />
      {results.length > 0 && (
        <div className="max-h-64 divide-y overflow-y-auto rounded-md border">
          {results.map((s) => (
            <button
              key={s.key}
              type="button"
              className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-muted/50"
              onClick={() => {
                onPick(draftFromSpell(s));
                setQuery("");
              }}
            >
              <span className="text-sm font-medium">{s.name}</span>
              <Badge variant="outline" className="shrink-0 text-xs">
                {levelLabel(s.level)}
              </Badge>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
