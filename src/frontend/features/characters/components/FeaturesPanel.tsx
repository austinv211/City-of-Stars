import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/components/ui/card";
import { Button } from "@/core/components/ui/button";
import { Plus, ScrollText } from "lucide-react";
import type { ChoiceState } from "@/lib/ruleset/engine";
import { useSheetChoicesContext } from "../context/sheetDraft";
import { useCharacterFeatures } from "../hooks/useCharacterFeatures";
import { rowKey, type PlacedChoices } from "../lib/sheetChoices";
import type { CharacterFeature } from "../types/character.types";
import { ChoiceGroups } from "./ChoiceGroups";
import { AddFeatureDialog } from "./AddFeatureDialog";
import { FeatureRow } from "./FeatureRow";

interface Props {
  characterId: string;
  canEdit: boolean;
}

/** The groups, plus row choices whose feature the sheet hasn't got yet. */
function groupsOf(placed: PlacedChoices, features: CharacterFeature[]) {
  const onSheet = new Set(features.map((f) => rowKey(f.source, f.name)));
  const homeless = [...placed.rows]
    .filter(([key]) => !onSheet.has(key))
    .flatMap(([, c]) => c);
  const order = ["Starting picks", "Feats", "Spells"] as const;
  return [
    ...order.map((g): [string, ChoiceState[]] => [g, placed.groups.get(g) ?? []]),
    ["More picks", homeless] as [string, ChoiceState[]],
  ];
}

export function FeaturesPanel({ characterId, canEdit }: Props) {
  const sheet = useSheetChoicesContext();
  const { features, addFeature, removeFeature, saveNote } =
    useCharacterFeatures(characterId);
  const [open, setOpen] = useState(false);
  if (!canEdit && features.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Class Features &amp; Traits
          </CardTitle>
          {canEdit && (
            <div className="flex gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs"
                onClick={() => setOpen(true)}
              >
                <Plus className="mr-1 h-3 w-3" /> Add
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {features.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-5 text-muted-foreground">
            <ScrollText className="h-7 w-7 opacity-40" />
            <p className="text-xs">No features yet</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {features.map((f) => (
              <FeatureRow
                key={f.id}
                feature={f}
                canEdit={canEdit}
                choices={sheet?.placed?.rows.get(rowKey(f.source, f.name)) ?? []}
                sheet={sheet}
                onRemove={() => void removeFeature(f.id)}
                onSaveNote={(note) => void saveNote(f.id, note)}
              />
            ))}
          </div>
        )}
        {sheet?.placed && (
          <ChoiceGroups
            groups={groupsOf(sheet.placed, features)}
            canEdit={canEdit}
            sheet={sheet}
          />
        )}
      </CardContent>

      <AddFeatureDialog open={open} onOpenChange={setOpen} onAdd={addFeature} />
    </Card>
  );
}
