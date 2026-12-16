import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/core/components/ui/input";
import { usePrices } from "@/core/context/currency";
import { searchEquipment, type EquipmentEntry } from "../lib/equipmentCatalog";

interface Props {
  catalog: readonly EquipmentEntry[];
  onPick: (entry: EquipmentEntry) => void;
  placeholder: string;
  /** Accessible name for the search box. */
  label: string;
}

const weightText = (w: number | null) => (w === null ? "" : ` · ${String(w)} lb.`);

/** Search the 2024 SRD equipment (decision 0012); every result shows its stats. */
export function EquipmentSearch({ catalog, onPick, placeholder, label }: Props) {
  const [query, setQuery] = useState("");
  const results = searchEquipment(catalog, query);
  const prices = usePrices();

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-2.5 top-3 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          className="pl-8 text-sm"
          aria-label={label}
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {results.length > 0 && (
        <ul
          className="max-h-64 divide-y overflow-y-auto rounded-md border"
          aria-label="Results"
        >
          {results.map((e) => (
            <li key={`${e.kind}:${e.key}`}>
              <button
                type="button"
                className="flex min-h-11 w-full flex-col items-start px-3 py-2 text-left hover:bg-muted/60"
                onClick={() => {
                  setQuery("");
                  onPick(e);
                }}
              >
                <span className="text-sm font-medium">{e.name}</span>
                <span className="line-clamp-2 text-xs text-muted-foreground">
                  {prices(`${e.summary} · ${e.cost}`)}
                  {weightText(e.weight)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {query.trim() && results.length === 0 && (
        <p className="py-2 text-center text-xs text-muted-foreground">
          Nothing in the 2024 rules matches
        </p>
      )}
    </div>
  );
}
