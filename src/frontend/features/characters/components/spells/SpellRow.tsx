import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { Badge } from "@/core/components/ui/badge";
import { RichText } from "@/core/components/RichText";
import { PreparedMark } from "../PreparedMark";
import type { CharacterSpell } from "../../types/character.types";

function SpellBadges({
  spell,
  always,
  castingNote,
}: {
  spell: CharacterSpell;
  always: boolean;
  castingNote: string | null;
}) {
  return (
    <>
      {castingNote && (
        <Badge
          variant="outline"
          className="px-1 py-0 text-xs"
          title="Cast with this ability"
        >
          {castingNote}
        </Badge>
      )}
      {always && (
        <Badge variant="outline" className="px-1 py-0 text-xs">
          Always prepared
        </Badge>
      )}
      {spell.concentration && (
        <Badge variant="outline" className="px-1 py-0 text-xs">
          Conc.
        </Badge>
      )}
      {spell.is_ritual && (
        <Badge variant="outline" className="px-1 py-0 text-xs">
          Ritual
        </Badge>
      )}
      {spell.attack_type && (
        <Badge variant="secondary" className="px-1 py-0 text-xs capitalize">
          {spell.attack_type}
        </Badge>
      )}
      {spell.damage_type && (
        <Badge variant="secondary" className="px-1 py-0 text-xs capitalize">
          {spell.damage_type}
        </Badge>
      )}
    </>
  );
}

function SpellDetails({ spell }: { spell: CharacterSpell }) {
  return (
    <div className="mt-1.5 space-y-1 text-xs text-muted-foreground">
      {spell.casting_time && <p>Cast: {spell.casting_time}</p>}
      {spell.range_text && <p>Range: {spell.range_text}</p>}
      {spell.components?.length ? (
        <p>Components: {spell.components.join(", ")}</p>
      ) : null}
      {spell.school && <p>School: {spell.school}</p>}
      {spell.description && (
        <RichText source="srd" size="xs" className="text-muted-foreground">
          {spell.description}
        </RichText>
      )}
    </div>
  );
}

export function SpellRow({
  spell,
  isOwn,
  always = false,
  castingNote = null,
  onDelete,
  onTogglePrepared,
}: {
  spell: CharacterSpell;
  isOwn: boolean;
  always?: boolean;
  castingNote?: string | null;
  onDelete: () => void;
  onTogglePrepared: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="space-y-1 rounded-md border px-3 py-2">
      <div className="flex items-start gap-2">
        {spell.level > 0 && (
          <PreparedMark
            name={spell.name}
            prepared={spell.is_prepared}
            always={always}
            canToggle={isOwn}
            onToggle={onTogglePrepared}
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              className="text-left text-sm font-medium hover:underline"
              onClick={() => setExpanded((v) => !v)}
            >
              {spell.name}
            </button>
            <SpellBadges spell={spell} always={always} castingNote={castingNote} />
          </div>
          {expanded && <SpellDetails spell={spell} />}
        </div>
        {isOwn && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${spell.name}`}
            className="-my-2 h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive sm:my-0 sm:h-6 sm:w-6"
            onClick={onDelete}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        )}
      </div>
    </div>
  );
}
