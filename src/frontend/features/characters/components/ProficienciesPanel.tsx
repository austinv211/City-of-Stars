import { useState, useRef } from "react";
import { Button } from "@/core/components/ui/button";
import { Input } from "@/core/components/ui/input";
import { Badge } from "@/core/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/components/ui/card";
import { X, Plus } from "lucide-react";
import { useProficiencyLists } from "../hooks/useProficiencyLists";
import type { ProficiencyOptions } from "../lib/grantLabels";
import type { Character } from "../types/character.types";

interface TagInputProps {
  label: string;
  values: string[];
  suggestions: string[];
  placeholder: string;
  isOwn: boolean;
  onAdd: (val: string) => void;
  onRemove: (val: string) => void;
}

function TagInput({
  label,
  values,
  suggestions,
  placeholder,
  isOwn,
  onAdd,
  onRemove,
}: TagInputProps) {
  const [query, setQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = query.trim()
    ? suggestions.filter(
        (s) => s.toLowerCase().includes(query.toLowerCase()) && !values.includes(s),
      )
    : [];

  function addValue(val: string) {
    const trimmed = val.trim();
    if (!trimmed || values.includes(trimmed)) return;
    onAdd(trimmed);
    setQuery("");
    setShowSuggestions(false);
  }

  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="mb-2 flex flex-wrap gap-1">
        {values.map((v) => (
          <Badge key={v} variant="secondary" className="gap-1 pr-1 text-xs">
            {v}
            {isOwn && (
              <button
                type="button"
                className="ml-0.5 hover:text-destructive"
                onClick={() => onRemove(v)}
              >
                <X className="h-2.5 w-2.5" />
              </button>
            )}
          </Badge>
        ))}
      </div>
      {isOwn && (
        <div className="relative">
          <div className="flex gap-1">
            <Input
              ref={inputRef}
              className="h-7 text-xs"
              value={query}
              placeholder={placeholder}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addValue(query);
              }}
            />
            <Button
              size="sm"
              variant="outline"
              className="h-7 w-7 p-0"
              onClick={() => addValue(query)}
            >
              <Plus className="h-3 w-3" />
            </Button>
          </div>
          {showSuggestions && filtered.length > 0 && (
            <div className="absolute z-10 mt-1 max-h-40 w-full overflow-y-auto rounded-md border bg-popover shadow-md">
              {filtered.slice(0, 8).map((s) => (
                <button
                  key={s}
                  type="button"
                  className="w-full px-3 py-1.5 text-left text-xs hover:bg-accent"
                  onMouseDown={() => addValue(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface Props {
  character: Character;
  isOwn: boolean;
  onRefresh: () => void;
  /** The 2024 suggestions for each picker (decision 0012). */
  options: ProficiencyOptions;
}

export function ProficienciesPanel({ character, isOwn, onRefresh, options }: Props) {
  const { add, remove } = useProficiencyLists(character, onRefresh);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Proficiencies &amp; Languages
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <TagInput
          label="Armor Proficiencies"
          values={character.armor_proficiencies}
          suggestions={options.armor}
          placeholder="Search armor…"
          isOwn={isOwn}
          onAdd={(v) => add("armor_proficiencies", v)}
          onRemove={(v) => remove("armor_proficiencies", v)}
        />
        <TagInput
          label="Weapon Proficiencies"
          values={character.weapon_proficiencies}
          suggestions={options.weapons}
          placeholder="Search weapons…"
          isOwn={isOwn}
          onAdd={(v) => add("weapon_proficiencies", v)}
          onRemove={(v) => remove("weapon_proficiencies", v)}
        />
        <TagInput
          label="Tool Proficiencies"
          values={character.tool_proficiencies}
          suggestions={options.tools}
          placeholder="Search tools…"
          isOwn={isOwn}
          onAdd={(v) => add("tool_proficiencies", v)}
          onRemove={(v) => remove("tool_proficiencies", v)}
        />
        <TagInput
          label="Languages Known"
          values={character.languages_known}
          suggestions={options.languages}
          placeholder="Search languages…"
          isOwn={isOwn}
          onAdd={(v) => add("languages_known", v)}
          onRemove={(v) => remove("languages_known", v)}
        />
      </CardContent>
    </Card>
  );
}
