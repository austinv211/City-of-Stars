import { initialsOf } from "@/lib/initials";
import { useNavigate } from "react-router";
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@/core/components/ui/avatar";
import { Badge } from "@/core/components/ui/badge";
import { Button } from "@/core/components/ui/button";
import { Card, CardContent } from "@/core/components/ui/card";
import { LevelBadge } from "./LevelBadge";
import { Trash2, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { AddOnSlot } from "@/core/addons/AddOnSlot";
import { useAddOnPortrait } from "@/core/addons/useAddOnHooks";
import type { Character } from "../types/character.types";

interface Props {
  character: Character;
  isOwn?: boolean;
  onDelete?: (character: Character) => void;
  onSetActive?: (character: Character) => void;
  onView?: (character: Character) => void;
}

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline"> = {
  active: "default",
  draft: "secondary",
  backup: "outline",
};

/** The portrait, or one an add-on swaps in (add-on base R1), else initials. */
function CharacterAvatar({ character }: { character: Character }) {
  const portrait =
    useAddOnPortrait(character.campaign_id, character.id) ?? character.portrait_url;
  const initials = initialsOf(character.name);
  return (
    <Avatar className="h-14 w-14 border-2 border-border shrink-0">
      {portrait && (
        <AvatarImage src={portrait} alt={character.name} className="object-cover" />
      )}
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  );
}

export function CharacterCard({
  character,
  isOwn,
  onDelete,
  onSetActive,
  onView,
}: Props) {
  const navigate = useNavigate();

  const showSetActive = isOwn && character.status !== "active" && onSetActive;
  const showDelete = isOwn && onDelete;

  return (
    <Card
      className={cn(
        "cursor-pointer border-border/60 transition-all duration-150 hover:border-primary/50 hover:shadow-sm",
      )}
      onClick={() => {
        if (onView) onView(character);
        else void navigate(`/characters/${character.id}`);
      }}
    >
      <CardContent className="p-4 flex items-center gap-4">
        <CharacterAvatar character={character} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold truncate">{character.name}</span>
            {isOwn && (
              <Badge variant="outline" className="text-xs">
                You
              </Badge>
            )}
            <Badge
              variant={STATUS_VARIANT[character.status] ?? "secondary"}
              className="text-xs capitalize"
            >
              {character.status}
            </Badge>
            {character.campaign_id && (
              <AddOnSlot
                name="characterBadge"
                props={{ campaignId: character.campaign_id, characterId: character.id }}
              />
            )}
            {character.level_up_pending && (
              <Badge variant="secondary" className="text-xs animate-pulse">
                Level Up! →
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground truncate mt-0.5">
            {character.species} {character.class}
            {character.subclass ? ` · ${character.subclass}` : ""}
          </p>
          <p className="text-xs text-muted-foreground">
            {character.background}
          </p>
        </div>
        <LevelBadge level={character.level} />
        {(!!showSetActive || !!showDelete) && (
          <div
            className="flex gap-1 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            {showSetActive && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-primary"
                title="Set as active character"
                onClick={() => onSetActive(character)}
              >
                <Star className="h-4 w-4" />
              </Button>
            )}
            {showDelete && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                title="Delete character"
                onClick={() => onDelete(character)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
