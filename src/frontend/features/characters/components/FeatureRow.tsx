import { Trash2, X } from "lucide-react";
import { Badge } from "@/core/components/ui/badge";
import { Button } from "@/core/components/ui/button";
import { Input } from "@/core/components/ui/input";
import { RichText } from "@/core/components/RichText";
import type { ChoiceState } from "@/lib/ruleset/engine";
import type { SheetChoices } from "../hooks/useSheetChoices";
import type { CharacterFeature } from "../types/character.types";
import { RowChoices } from "./RowChoices";

const SOURCE_LABEL: Record<string, string> = {
  class: "Class",
  subclass: "Subclass",
  feat: "Feat",
  species: "Species",
  background: "Background",
  custom: "Custom",
};

interface Props {
  feature: CharacterFeature;
  canEdit: boolean;
  choices: readonly ChoiceState[];
  sheet: SheetChoices | null;
  onRemove: () => void;
  onSaveNote: (note: string) => void;
}

/**
 * Notes (decision 0018): a custom feature keeps an editable notes field;
 * text typed into the old box on any other row stays visible, and can be
 * cleared.
 */
function FeatureNote({
  feature,
  canEdit,
  onSaveNote,
}: Omit<Props, "choices" | "sheet" | "onRemove">) {
  const note = feature.choice ?? "";
  if (feature.source === "custom" && canEdit) {
    return (
      <Input
        defaultValue={note}
        aria-label={`Notes for ${feature.name}`}
        placeholder="Notes…"
        className="mt-1.5 h-11 text-xs sm:h-7"
        onBlur={(e) => {
          if (e.target.value.trim() !== note) onSaveNote(e.target.value.trim());
        }}
      />
    );
  }
  if (!note) return null;
  return (
    <p className="mt-1 flex items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Note:</span>
      <span className="min-w-0 flex-1 font-medium">{note}</span>
      {canEdit && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Clear the note on ${feature.name}`}
          className="-my-2 h-11 w-11 shrink-0 text-muted-foreground sm:my-0 sm:h-6 sm:w-6"
          onClick={() => onSaveNote("")}
        >
          <X className="h-3 w-3" />
        </Button>
      )}
    </p>
  );
}

export function FeatureRow({
  feature: f,
  canEdit,
  choices,
  sheet,
  onRemove,
  onSaveNote,
}: Props) {
  return (
    <div className="rounded-md border border-border/60 px-3 py-2" data-feature={f.name}>
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{f.name}</span>
        <Badge variant="outline" className="shrink-0 text-[10px]">
          Lv {f.level_gained}
        </Badge>
        {f.source !== "class" && (
          <Badge variant="secondary" className="shrink-0 text-[10px]">
            {SOURCE_LABEL[f.source] ?? f.source}
          </Badge>
        )}
        {canEdit && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${f.name}`}
            className="-my-2 h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive sm:my-0 sm:h-6 sm:w-6"
            onClick={onRemove}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        )}
      </div>
      {f.description && (
        <RichText
          source="srd"
          size="xs"
          clamp={3}
          className="mt-1 text-muted-foreground"
        >
          {f.description}
        </RichText>
      )}
      {sheet && <RowChoices choices={choices} canEdit={canEdit} sheet={sheet} />}
      <FeatureNote feature={f} canEdit={canEdit} onSaveNote={onSaveNote} />
    </div>
  );
}
