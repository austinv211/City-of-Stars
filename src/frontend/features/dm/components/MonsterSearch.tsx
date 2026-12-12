import { useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Input } from "@/core/components/ui/input";
import type { MonsterContent } from "@/lib/ruleset/schema";
import { searchByName } from "@/lib/searchByName";

interface Props {
  /** The 2024 SRD stat blocks; null while they load. */
  monsters: readonly MonsterContent[] | null;
  /** Picking a row: the row itself is the button. */
  onPick?: (monster: MonsterContent) => void;
  /** Buttons at the end of each row, when a row offers more than one thing. */
  renderActions?: (monster: MonsterContent) => ReactNode;
}

function Row({
  monster,
  onPick,
}: {
  monster: MonsterContent;
  onPick?: Props["onPick"];
}) {
  const text = (
    <>
      <span className="block text-sm font-medium">{monster.name}</span>
      <span className="block text-xs text-muted-foreground">
        {monster.summary} · AC {monster.ac} · HP {monster.hp}
      </span>
    </>
  );
  if (!onPick) return <div className="min-w-0 flex-1">{text}</div>;
  return (
    <button
      type="button"
      className="min-h-11 min-w-0 flex-1 text-left"
      onClick={() => onPick(monster)}
    >
      {text}
    </button>
  );
}

/** Search the 2024 SRD monsters by name (decision 0012). */
export function MonsterSearch({ monsters, onPick, renderActions }: Props) {
  const [query, setQuery] = useState("");
  const results = monsters ? searchByName(monsters, query, 15) : [];
  // Picking fills the form below; the list closes so it doesn't cover it.
  const pick =
    onPick &&
    ((m: MonsterContent) => {
      onPick(m);
      setQuery("");
    });
  return (
    <div className="space-y-2">
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search 2024 monsters"
        placeholder="Search monsters… (e.g. goblin, aboleth)"
      />
      {!monsters && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" /> Loading monsters…
        </p>
      )}
      {monsters && query.trim() && results.length === 0 && (
        <p className="py-2 text-center text-xs text-muted-foreground">
          No monsters match
        </p>
      )}
      {results.length > 0 && (
        <ul className="max-h-60 divide-y divide-border overflow-y-auto border border-border">
          {results.map((m) => (
            <li
              key={m.key}
              className="flex items-center gap-2 px-3 py-1.5 hover:bg-muted/50"
            >
              <Row monster={m} onPick={pick} />
              {renderActions?.(m)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
